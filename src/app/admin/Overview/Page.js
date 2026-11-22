
"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import "@/app/style/admin.css";

import { createClient } from "@/lib/supabase/client";
import ReportDetailsModal from "@/components/modals/Admin/DetailedReportModal/page.js";
import ResidentProfileModal from "@/components/modals/Admin/ResidentProfileModal/page";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faClock,
    faSpinner,
    faCircleCheck,
    faFileCircleXmark,
    faMagnifyingGlass,
    faCalendarDays,
    faTriangleExclamation,
    faCircleInfo,
    faEye
} from "@fortawesome/free-solid-svg-icons";

const statusLabels = {
    pending: "Pending",
    in_progress: "In Progress",
    rejected: "Rejected",
    resolved: "Resolved"
};

const statusIcons = {
    pending: faClock,
    in_progress: faSpinner,
    rejected: faFileCircleXmark,
    resolved: faCircleCheck
};

const statusClasses = {
    pending: "status-pending",
    in_progress: "status-progress",
    rejected: "status-rejected",
    resolved: "status-resolved"
};

const priorityLabels = {
    urgent: "Urgent",
    attention_needed: "Attention Needed",
    non_urgent: "Non-Urgent"
};

function formatDate(date) {
    if (!date) return "No date";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "No date";
    }

    return parsedDate.toLocaleDateString("en-PH", {
        month: "2-digit",
        day: "2-digit",
        year: "numeric"
    });
}

function normalizeText(value) {
    return String(value ?? "")
        .toLowerCase()
        .trim()
        .replace(/[_-]+/g, " ")
        .replace(/\s+/g, " ");
}

function matchesSearch(report, search) {
    const query = normalizeText(search);

    if (!query) return true;

    const reportTypeLabel =
        report.report_type === "community_complaint"
            ? "Community Complaint"
            : report.report_type === "disaster_report"
                ? "Disaster Report"
                : report.report_type;

    const searchableFields = [
        report.report_number,
        report.report_number != null
            ? `#${report.report_number}`
            : "",
        report.title,
        report.category,
        report.description,
        report.location,
        report.report_type,
        reportTypeLabel,
        report.status,
        statusLabels[report.status],
        report.priority,
        priorityLabels[report.priority],
        report.assigned_official,
        report.created_at,
        formatDate(report.created_at)
    ];

    const searchableText = searchableFields
        .filter(value => value !== null && value !== undefined)
        .map(normalizeText)
        .join(" ");

    return query
        .split(" ")
        .every(word => searchableText.includes(word));
}

function ReportStatus({ status }) {
    const normalizedStatus = String(status || "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

    return (
        <span
            className={`report-status status-pill status-${normalizedStatus} ${
                statusClasses[normalizedStatus] || ""
            }`}
        >
            <FontAwesomeIcon
                icon={statusIcons[normalizedStatus] || faCircleInfo}
            />

            {statusLabels[normalizedStatus] || status || "Unknown"}
        </span>
    );
}

function ReportPriority({ priority }) {
    return (
        <span className={`report-priority priority-${priority}`}>
            <FontAwesomeIcon
                icon={
                    priority === "urgent"
                        ? faTriangleExclamation
                        : faCircleInfo
                }
            />

            {priorityLabels[priority] || priority || "N/A"}
        </span>
    );
}

function ReportCard({ report, onViewDetails }) {
    const isAssigned = Boolean(
        report.assigned_official_id || report.is_assigned
    );

    return (
        <article className="assigned-report-card">

            <div
                className={`assigned-report-header ${
                    isAssigned ? "assigned" : "unassigned"
                }`}
            >
                {isAssigned
                    ? `ASSIGNED TO | BRGY. ${report.assigned_official || "Official"}`
                    : "UNASSIGNED"
                }
            </div>

            <div className="assigned-report-content">

                <div className="assigned-report-labels">

                    <ReportStatus status={report.status} />

                    <ReportPriority priority={report.priority} />

                </div>

                <h2>{report.title}</h2>

                <p className="assigned-report-date">
                    <FontAwesomeIcon icon={faCalendarDays} />

                    {formatDate(report.created_at)}
                </p>

                <div className="assigned-report-actions">

                    <button
                        type="button"
                        className="view-details-bttn"
                        onClick={() => onViewDetails(report)}
                    >
                        <FontAwesomeIcon icon={faEye} />

                        View Details
                    </button>

                </div>

            </div>

        </article>
    );
}

function RecentReportCard({ report, onViewDetails }) {
    return (
        <article className="compact-report-card">

            <div className="compact-report-main">

                <ReportStatus status={report.status} />

                <h2>{report.title}</h2>

                <span className="compact-report-date">
                    <FontAwesomeIcon icon={faCalendarDays} />

                    {formatDate(report.created_at)}
                </span>

            </div>

            <p className="compact-report-location">
                {report.location}
            </p>

            <p className="compact-report-description">
                {report.description}
            </p>

            <div className="compact-report-actions">

                <ReportPriority priority={report.priority} />

                <button
                    type="button"
                    className="view-details-bttn"
                    onClick={() => onViewDetails(report)}
                >
                    <FontAwesomeIcon icon={faEye} />

                    View Details
                </button>

            </div>

        </article>
    );
}

export default function Overview() {
    const supabase = useMemo(() => createClient(), []);

    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [casesSearch, setCasesSearch] = useState("");
    const [currentCasesSearch, setCurrentCasesSearch] = useState("");

    const [selectedReport, setSelectedReport] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);

    const [selectedResident, setSelectedResident] = useState(null);
    const [isResidentProfileOpen, setIsResidentProfileOpen] = useState(false);

    const fetchReports = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const { data, error: fetchError } = await supabase
                .from("reports")
                .select(`
                    *,
                    report_assignments (
                        id,
                        official_id,
                        assigned_at,
                        unassigned_at,
                        profiles!report_assignments_official_id_fkey (
                            first_name,
                            last_name
                        )
                    )
                `)
                .is("archived_at", null)
                .order("created_at", { ascending: false });

            if (fetchError) throw fetchError;

            const formattedReports = (data || []).map(report => {
                const activeAssignment = report.report_assignments
                    ?.filter(assignment => assignment.unassigned_at === null)
                    .sort((a, b) =>
                        new Date(b.assigned_at) - new Date(a.assigned_at)
                    )[0];

                const official = activeAssignment?.profiles;

                const officialName = official
                    ? [
                        official.first_name,
                        official.last_name
                    ].filter(Boolean).join(" ")
                    : null;

                return {
                    ...report,
                    is_assigned: Boolean(activeAssignment),
                    assigned_official: officialName,
                    assigned_official_id:
                        activeAssignment?.official_id || null
                };
            });

            setReports(formattedReports);

        } catch (fetchError) {
            console.error(
                "Overview reports fetch error:",
                fetchError
            );

            setError("Failed to load reports.");
            setReports([]);

        } finally {
            setLoading(false);
        }
    }, [supabase]);

    useEffect(() => {
        fetchReports();
    }, [fetchReports]);

    const pendingCount = useMemo(
        () => reports.filter(
            report => report.status === "pending"
        ).length,
        [reports]
    );

    const inProgressCount = useMemo(
        () => reports.filter(
            report => report.status === "in_progress"
        ).length,
        [reports]
    );

    const resolvedCount = useMemo(
        () => reports.filter(
            report => report.status === "resolved"
        ).length,
        [reports]
    );

    const rejectedCount = useMemo(
        () => reports.filter(
            report => report.status === "rejected"
        ).length,
        [reports]
    );

    const communityComplaints = useMemo(
        () => reports.filter(
            report => report.report_type === "community_complaint"
        ),
        [reports]
    );

    const disasterReports = useMemo(
        () => reports.filter(
            report => report.report_type === "disaster_report"
        ),
        [reports]
    );

    const filteredCommunityComplaints = useMemo(
        () => communityComplaints.filter(
            report => matchesSearch(report, casesSearch)
        ),
        [communityComplaints, casesSearch]
    );

    const filteredDisasterReports = useMemo(
        () => disasterReports.filter(
            report => matchesSearch(report, casesSearch)
        ),
        [disasterReports, casesSearch]
    );

    const currentCases = useMemo(
        () => reports.filter(
            report => report.status === "in_progress"
        ),
        [reports]
    );

    const filteredCurrentCases = useMemo(
        () => currentCases.filter(
            report => matchesSearch(report, currentCasesSearch)
        ),
        [currentCases, currentCasesSearch]
    );

    const recentReports = useMemo(
        () => reports.slice(0, 5),
        [reports]
    );

    function prepareReport(report) {
        return {
            ...report,
            type:
                report.report_type === "disaster_report"
                    ? "Disaster Report"
                    : "Community Complaint",
            is_assigned: Boolean(report.assigned_official_id),
            photos: report.photos || [],
            resident: report.resident || null
        };
    }

    function handleViewDetails(report) {
        setSelectedReport(prepareReport(report));
    }

    async function updateReportStatus(report, newStatus) {
        if (!report?.id || actionLoading) {
            throw new Error("An action is already in progress.");
        }

        if (
            newStatus !== "resolved" &&
            !window.confirm("Are you sure you want to reject this report?")
        ) {
            return;
        }

        setActionLoading(true);

        try {
            const { data, error: updateError } = await supabase
                .from("reports")
                .update({
                    status: newStatus,
                    updated_at: new Date().toISOString()
                })
                .eq("id", report.id)
                .select();

            if (updateError) throw updateError;

            if (!data?.length) {
                throw new Error(
                    "No report was updated. Check your Supabase UPDATE policy."
                );
            }

            const updatedReport = data[0];

            setReports(previous =>
                previous.map(item =>
                    item.id === report.id
                        ? { ...item, ...updatedReport }
                        : item
                )
            );

            setSelectedReport(null);

        } catch (updateError) {
            console.error(
                "Report status update error:",
                updateError
            );

            window.alert(
                `Failed to update report: ${updateError.message}`
            );

            throw updateError;

        } finally {
            setActionLoading(false);
        }
    }

    async function handleAccept(report) {
        if (!report?.id || actionLoading) return;

        if (
            !window.confirm(
                "Accept this case and assign it to yourself?"
            )
        ) {
            return;
        }

        setActionLoading(true);

        try {
            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError) throw authError;

            if (!user) {
                throw new Error("You must be logged in.");
            }

            const {
                data: profile,
                error: profileError
            } = await supabase
                .from("profiles")
                .select("role")
                .eq("id", user.id)
                .single();

            if (profileError) throw profileError;

            if (profile.role !== "admin") {
                throw new Error(
                    "Only administrators can accept cases."
                );
            }

            const {
                data: existing,
                error: existingError
            } = await supabase
                .from("report_assignments")
                .select("id")
                .eq("report_id", report.id)
                .is("unassigned_at", null)
                .limit(1);

            if (existingError) throw existingError;

            if (existing?.length) {
                throw new Error(
                    "This case is already assigned."
                );
            }

            const {
                data: assignment,
                error: assignError
            } = await supabase
                .from("report_assignments")
                .insert({
                    report_id: report.id,
                    official_id: user.id,
                    assigned_by: user.id
                })
                .select()
                .single();

            if (assignError) throw assignError;

            const {
                data: updatedReports,
                error: updateError
            } = await supabase
                .from("reports")
                .update({
                    status: "in_progress",
                    updated_at: new Date().toISOString()
                })
                .eq("id", report.id)
                .eq("status", "pending")
                .select();

            if (updateError || !updatedReports?.length) {
                await supabase
                    .from("report_assignments")
                    .update({
                        unassigned_at: new Date().toISOString()
                    })
                    .eq("id", assignment.id);

                throw updateError ||
                    new Error("Unable to update report status.");
            }

            await fetchReports();
            setSelectedReport(null);

        } catch (acceptError) {
            console.error(
                "Accept case error:",
                acceptError
            );

            window.alert(
                `Failed to accept case: ${acceptError.message}`
            );

        } finally {
            setActionLoading(false);
        }
    }

    async function handleWithdraw(report) {
        if (!report?.id || actionLoading) return;

        if (
            !window.confirm(
                "Withdraw your assignment from this case?"
            )
        ) {
            return;
        }

        setActionLoading(true);

        try {
            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError) throw authError;

            if (!user) {
                throw new Error("You must be logged in.");
            }

            const {
                data: assignment,
                error: assignmentError
            } = await supabase
                .from("report_assignments")
                .select("id, official_id")
                .eq("report_id", report.id)
                .is("unassigned_at", null)
                .maybeSingle();

            if (assignmentError) throw assignmentError;

            if (!assignment) {
                throw new Error("No active assignment found.");
            }

            if (assignment.official_id !== user.id) {
                throw new Error(
                    "You can only withdraw cases assigned to you."
                );
            }

            const {
                data: updatedAssignments,
                error: withdrawError
            } = await supabase
                .from("report_assignments")
                .update({
                    unassigned_at: new Date().toISOString()
                })
                .eq("id", assignment.id)
                .is("unassigned_at", null)
                .select();

            if (withdrawError) throw withdrawError;

            if (!updatedAssignments?.length) {
                throw new Error(
                    "Assignment could not be withdrawn."
                );
            }

            const {
                data: updatedReports,
                error: updateError
            } = await supabase
                .from("reports")
                .update({
                    status: "pending",
                    updated_at: new Date().toISOString()
                })
                .eq("id", report.id)
                .eq("status", "in_progress")
                .select();

            if (updateError || !updatedReports?.length) {
                throw updateError ||
                    new Error("Unable to update report status.");
            }

            await fetchReports();
            setSelectedReport(null);

        } catch (withdrawError) {
            console.error(
                "Withdraw assignment error:",
                withdrawError
            );

            window.alert(
                `Failed to withdraw assignment: ${withdrawError.message}`
            );

        } finally {
            setActionLoading(false);
        }
    }

    function handleViewProfile(resident) {
        setSelectedResident(resident || {});
        setIsResidentProfileOpen(true);
    }

    return (
        <main className="admin-overview-page">

            <section className="overview-welcome-container">

                <h1>Kamusta, Brgy. Off. Name</h1>

                <p>
                    Manage your community reports and monitor their progress.
                </p>

                <div className="overview-statistics">

                    <div className="overview-statistics-pending">
                        <FontAwesomeIcon icon={faClock} />

                        <div>
                            <p>PENDING</p>
                            <h2>{pendingCount}</h2>
                        </div>
                    </div>

                    <div className="overview-statistics-in-progress">
                        <FontAwesomeIcon icon={faSpinner} />

                        <div>
                            <p>IN PROGRESS</p>
                            <h2>{inProgressCount}</h2>
                        </div>
                    </div>

                    <div className="overview-statistics-resolved">
                        <FontAwesomeIcon icon={faCircleCheck} />

                        <div>
                            <p>RESOLVED</p>
                            <h2>{resolvedCount}</h2>
                        </div>
                    </div>

                    <div className="overview-statistics-rejected">
                        <FontAwesomeIcon icon={faFileCircleXmark} />

                        <div>
                            <p>REJECTED</p>
                            <h2>{rejectedCount}</h2>
                        </div>
                    </div>

                </div>

            </section>

            <section className="overview-cases-layout">

                <div className="overview-cases-container">

                    <div className="overview-section-header">

                        <h2>Cases</h2>

                        <div className="overview-search">

                            <input
                                type="search"
                                placeholder="Search..."
                                aria-label="Search cases"
                                value={casesSearch}
                                onChange={event =>
                                    setCasesSearch(event.target.value)
                                }
                            />

                            <FontAwesomeIcon
                                icon={faMagnifyingGlass}
                            />

                        </div>

                    </div>

                    <div className="overview-case-categories">

                        <div className="overview-case-category">

                            <h3>Community Complaints</h3>

                            <div className="overview-case-list">

                                {loading ? (
                                    <p>Loading complaints...</p>
                                ) : filteredCommunityComplaints.length > 0 ? (

                                    filteredCommunityComplaints.map(report => (
                                        <ReportCard
                                            key={report.id}
                                            report={report}
                                            onViewDetails={handleViewDetails}
                                        />
                                    ))

                                ) : (
                                    <p>
                                        {casesSearch.trim()
                                            ? "No matching community complaints found."
                                            : "No community complaints found."}
                                    </p>
                                )}

                            </div>

                        </div>

                        <div className="overview-case-category">

                            <h3>Disaster Reports</h3>

                            <div className="overview-case-list">

                                {loading ? (
                                    <p>Loading disaster reports...</p>
                                ) : filteredDisasterReports.length > 0 ? (

                                    filteredDisasterReports.map(report => (
                                        <ReportCard
                                            key={report.id}
                                            report={report}
                                            onViewDetails={handleViewDetails}
                                        />
                                    ))

                                ) : (
                                    <p>
                                        {casesSearch.trim()
                                            ? "No matching disaster reports found."
                                            : "No disaster reports found."}
                                    </p>
                                )}

                            </div>

                        </div>

                    </div>

                </div>

                <div className="overview-current-cases-container">

                    <div className="overview-section-header">

                        <h2>Current Cases</h2>

                        <div className="overview-search">

                            <input
                                type="search"
                                placeholder="Search..."
                                aria-label="Search current cases"
                                value={currentCasesSearch}
                                onChange={event =>
                                    setCurrentCasesSearch(event.target.value)
                                }
                            />

                            <FontAwesomeIcon
                                icon={faMagnifyingGlass}
                            />

                        </div>

                    </div>

                    <div className="overview-current-cases-count">
                        <h2>Total Cases: {currentCases.length}</h2>
                    </div>

                    <div className="overview-current-cases-list">

                        {loading ? (
                            <p>Loading current cases...</p>
                        ) : filteredCurrentCases.length > 0 ? (

                            filteredCurrentCases.map(report => (
                                <ReportCard
                                    key={report.id}
                                    report={report}
                                    onViewDetails={handleViewDetails}
                                />
                            ))

                        ) : (
                            <p>
                                {currentCasesSearch.trim()
                                    ? "No matching current cases found."
                                    : "No current cases found."}
                            </p>
                        )}

                    </div>

                </div>

            </section>

            <section className="overview-recent-reports-container">

                <div className="overview-section-header">
                    <h2>Recent Filed Complaints / Reports</h2>
                </div>

                <div className="overview-recent-reports-list">

                    {loading ? (
                        <p>Loading recent reports...</p>
                    ) : recentReports.length > 0 ? (

                        recentReports.map(report => (
                            <RecentReportCard
                                key={report.id}
                                report={report}
                                onViewDetails={handleViewDetails}
                            />
                        ))

                    ) : (
                        <p>No reports submitted yet.</p>
                    )}

                </div>

            </section>

            {error && (
                <p className="overview-error-message">
                    {error}
                </p>
            )}

            {selectedReport && (
                <ReportDetailsModal
                    report={selectedReport}
                    onClose={() => setSelectedReport(null)}
                    onAccept={handleAccept}
                    onWithdraw={handleWithdraw}
                    onResolve={async (report, resolutionData) => {
                        console.log(
                            "Resolution details:",
                            resolutionData?.resolutionDetails
                        );

                        console.log(
                            "Attached file:",
                            resolutionData?.attachedFile?.name
                        );

                        await updateReportStatus(report, "resolved");
                    }}
                    onReject={report =>
                        updateReportStatus(report, "rejected")
                    }
                    onViewProfile={handleViewProfile}
                />
            )}

            {isResidentProfileOpen && selectedResident && (
                <ResidentProfileModal
                    resident={selectedResident}
                    onClose={() => {
                        setIsResidentProfileOpen(false);
                        setSelectedResident(null);
                    }}
                    onViewDetails={report => {
                        setIsResidentProfileOpen(false);
                        setSelectedResident(null);
                        setSelectedReport(prepareReport(report));
                    }}
                />
            )}

        </main>
    );
}
