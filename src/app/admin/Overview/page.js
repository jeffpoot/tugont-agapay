"use client";

import {
    useEffect,
    useMemo,
    useState,
    useCallback,
    useRef
} from "react";

import "@/app/style/admin.css";
import AnimatedCount from "@/components/shared/AnimatedCount";

import Link from "next/link";
import {
    useCaseActionDialogs,
    CaseActionDialog
} from "@/components/modals/Admin/CaseActionDialogs/CaseActionDialogs";

import { createClient } from "@/lib/supabase/client";

import ReportDetailsModal from "@/components/modals/Admin/DetailedReportModal/page";
import ResidentProfileModal from "@/components/modals/Admin/ResidentProfileModal/page";
import {
    getCurrentReportMonth,
    isReportInMonth,
    matchesReportSearch
} from "@/lib/reports/reportSearch";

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


/* =====================================================================
   REPORT LABELS AND ICONS
   ===================================================================== */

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


/* =====================================================================
   REJECTION REASON VALUES
   ===================================================================== */

const REJECTION_REASON_VALUES = {
    "Duplicate or previously reported complaint":
        "duplicate",

    "Insufficient information provided":
        "insufficient_information",

    "Complaint is outside the barangay's jurisdiction":
        "outside_jurisdiction",

    "Report could not be verified":
        "could_not_verify",

    "Complaint does not meet the requirements for processing":
        "does_not_meet_requirements",

    "Issue has already been resolved":
        "already_resolved",

    "Invalid or inappropriate report":
        "invalid_or_inappropriate",

    "Other Reason":
        "other"
};


/* =====================================================================
   FILE VALIDATION
   ===================================================================== */

const MAX_FILE_SIZE = 30 * 1024 * 1024;

const ALLOWED_FILE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf"
];


/* =====================================================================
   HELPER FUNCTIONS
   ===================================================================== */

function formatDate(date) {

    if (!date) return "No date";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "No date";
    }

    return parsedDate.toLocaleDateString("en-PH", {
        month: "2-digit",
        day: "2-digit",
        year: "numeric",
        timeZone: "Asia/Manila"
    });

}


function getTimestamp(value) {

    if (!value) return 0;

    const timestamp = new Date(value).getTime();

    return Number.isFinite(timestamp)
        ? timestamp
        : 0;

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

    if (matchesReportSearch(report, search)) {
        return true;
    }

    const reportTypeLabel =
        report.report_type === "community_complaint"

            ? "Community Complaint"

            : report.report_type === "disaster_report"

                ? "Disaster Report"

                : report.report_type;

    const searchableFields = [

        report.report_reference,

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
        report.submission_source,
        report.walk_in_resident_name,
        report.walk_in_resident_address,

        report.submission_source === "walk_in"
            ? "Walk-in Official Submission"
            : "Online Submission",

        report.created_at,
        formatDate(report.created_at),

        report.pending_submission
            ? "Awaiting Super Admin Approval"
            : "",

        report.returned_submission
            ? "Returned for Revision"
            : ""

    ];

    const searchableText = searchableFields

        .filter(value =>
            value !== null &&
            value !== undefined
        )

        .map(normalizeText)

        .join(" ");

    return query
        .split(" ")
        .every(word =>
            searchableText.includes(word)
        );

}


/* =====================================================================
   DETERMINE LATEST OFFICIAL SUBMISSION
   ===================================================================== */

function getLatestSubmission(
    resolution,
    rejection
) {

    const resolutionTime = getTimestamp(
        resolution?.submitted_at
    );

    const rejectionTime = getTimestamp(
        rejection?.rejected_at
    );

    if (
        rejection &&
        (
            !resolution ||
            rejectionTime > resolutionTime
        )
    ) {

        return {
            ...rejection,
            submission_type: "rejection"
        };

    }

    if (resolution) {

        return {
            ...resolution,
            submission_type: "resolution"
        };

    }

    return null;

}


/* =====================================================================
   REPORT STATUS COMPONENT
   ===================================================================== */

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
                icon={
                    statusIcons[normalizedStatus] ||
                    faCircleInfo
                }
            />

            {statusLabels[normalizedStatus] ||
                status ||
                "Unknown"}

        </span>

    );

}


/* =====================================================================
   REPORT PRIORITY COMPONENT
   ===================================================================== */

function ReportPriority({ priority }) {

    return (

        <span className={`report-priority priority-${priority}`}>

            <FontAwesomeIcon
                icon={
                    priority === "urgent" ||
                    priority === "attention_needed"

                        ? faTriangleExclamation

                        : faCircleInfo
                }
            />

            {priorityLabels[priority] ||
                priority ||
                "N/A"}

        </span>

    );

}


/* =====================================================================
   SUBMISSION STATUS INDICATOR
   ===================================================================== */

function SubmissionIndicator({
    report,
    className
}) {

    if (report.status !== "in_progress") {
        return null;
    }

    if (report.pending_submission) {

        return (

            <p className={className}>

                <FontAwesomeIcon
                    icon={faClock}
                />

                Awaiting Super Admin Approval

            </p>

        );

    }

    if (report.returned_submission) {

        return (

            <p className={className}>

                <FontAwesomeIcon
                    icon={faTriangleExclamation}
                />

                Returned for Revision

            </p>

        );

    }

    return null;

}


/* =====================================================================
   REPORT CARD COMPONENT
   ===================================================================== */

function ReportCard({
    report,
    onViewDetails,
    isCurrentCase = false
}) {

    const isAssigned = Boolean(

        report.assigned_official_id ||

        report.is_assigned

    );

    // Compact horizontal layout exclusively for unassigned pending cases.
    if (!isAssigned && report.status === "pending") {
        return (
            <article className="overview-unassigned-card">
                <div className="overview-unassigned-meta">
                    <span className="overview-unassigned-label">Unassigned</span>
                    <span className="overview-unassigned-date">
                        <FontAwesomeIcon icon={faCalendarDays} aria-hidden="true" />
                        {formatDate(report.created_at)}
                    </span>
                </div>
                <div className="overview-unassigned-body">
                    <div className="overview-unassigned-info">
                        <h2>{report.title}</h2>
                        <div className="overview-unassigned-labels">
                            <ReportStatus status={report.status} />
                            <ReportPriority priority={report.priority} />
                        </div>
                    </div>
                    <button
                        type="button"
                        className="view-details-bttn overview-unassigned-view"
                        onClick={() => onViewDetails(report)}
                    >
                        <FontAwesomeIcon icon={faEye} aria-hidden="true" />
                        View Details
                    </button>
                </div>
            </article>
        );
    }

    return (

        <article className="assigned-report-card">

            {/* Assignment Header */}

            <div
                className={`assigned-report-header ${
                    isAssigned
                        ? "assigned"
                        : "unassigned"
                }`}
            >

                {isCurrentCase
                    ? "View details to manage this case."
                    : isAssigned

                    ? `ASSIGNED TO | BRGY. ${
                        report.assigned_official ||
                        "Official"
                    }`

                    : "unassigned"}

            </div>


            {/* Report Content */}

            <div className="assigned-report-content">

                <div className="assigned-report-labels">

                    <ReportStatus
                        status={report.status}
                    />

                    <ReportPriority
                        priority={report.priority}
                    />

                </div>

                <h2>
                    {report.title}
                </h2>

                <p className="assigned-report-date">

                    <FontAwesomeIcon
                        icon={faCalendarDays}
                    />

                    {formatDate(report.created_at)}

                </p>


                {/* Submission Approval Indicator */}

                <SubmissionIndicator
                    report={report}
                    className="assigned-report-date"
                />


                {/* Report Actions */}

                <div className="assigned-report-actions">

                    <button
                        type="button"
                        className="view-details-bttn"
                        onClick={() =>
                            onViewDetails(report)
                        }
                    >

                        <FontAwesomeIcon
                            icon={faEye}
                        />

                        View Details

                    </button>

                </div>

            </div>

        </article>

    );

}


/* =====================================================================
   RECENT REPORT CARD COMPONENT
   ===================================================================== */

function RecentReportCard({
    report,
    onViewDetails
}) {

    return (

        <article className="compact-report-card">

            <div className="compact-report-main">

                <ReportStatus
                    status={report.status}
                />

                <h2>
                    {report.title}
                </h2>

                <span className="compact-report-date">

                    <FontAwesomeIcon
                        icon={faCalendarDays}
                    />

                    {formatDate(report.created_at)}

                </span>

            </div>

            <p className="compact-report-location">

                {report.location}

            </p>

            <p className="compact-report-description">

                {report.description}

            </p>


            {/* Submission Approval Indicator */}

            <SubmissionIndicator
                report={report}
                className="compact-report-date"
            />

            <div className="compact-report-actions">

                <ReportPriority
                    priority={report.priority}
                />

                <button
                    type="button"
                    className="view-details-bttn"
                    onClick={() =>
                        onViewDetails(report)
                    }
                >

                    <FontAwesomeIcon
                        icon={faEye}
                    />

                    View Details

                </button>

            </div>

        </article>

    );

}


/* =====================================================================
   MAIN ADMIN OVERVIEW
   ===================================================================== */

export default function Overview() {
    const caseDialogs = useCaseActionDialogs();

    const supabase = useMemo(
        () => createClient(),
        []
    );


    /* =================================================================
       STATES
       ================================================================= */

    const [reports, setReports] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [casesSearch, setCasesSearch] =
        useState("");

    const [currentCasesSearch, setCurrentCasesSearch] =
        useState("");

    const [selectedReport, setSelectedReport] =
        useState(null);

    const [actionLoading, setActionLoading] =
        useState(false);

    const [selectedResident, setSelectedResident] =
        useState(null);

    const [
        isResidentProfileOpen,
        setIsResidentProfileOpen
    ] = useState(false);


    /* ---------- Logged-in Official Information ---------- */

    const [officialName, setOfficialName] =
        useState("");

    const [officialId, setOfficialId] =
        useState(null);

    const [officialLoading, setOfficialLoading] =
        useState(true);

    const [officialError, setOfficialError] =
        useState("");

    const actionLock = useRef(false);


    /* =================================================================
       FETCH LOGGED-IN OFFICIAL

       The authenticated user's UUID is used to determine
       which Current Cases belong to this account.
       ================================================================= */

    useEffect(() => {

        let cancelled = false;

        let authVersion = 0;

        const {
            data: { subscription }
        } = supabase.auth.onAuthStateChange(
            (event, session) => {

                authVersion += 1;

                if (cancelled) return;

                const currentUserId =
                    session?.user?.id || null;

                setOfficialId(currentUserId);

                setOfficialLoading(false);

                setOfficialError("");

                if (!currentUserId) {

                    setOfficialName("");

                    setSelectedReport(null);

                    setSelectedResident(null);

                    setIsResidentProfileOpen(false);

                }

            }
        );

        async function loadOfficial() {

            const requestVersion = authVersion;

            try {

                const {
                    data: { user },
                    error: authError
                } = await supabase.auth.getUser();

                if (
                    cancelled ||
                    requestVersion !== authVersion
                ) {
                    return;
                }

                if (authError) {
                    throw authError;
                }

                if (!user) {

                    setOfficialId(null);

                    setOfficialError(
                        "Unable to identify the logged-in official."
                    );

                    return;

                }

                setOfficialId(user.id);

                setOfficialError("");

            } catch (err) {

                if (
                    cancelled ||
                    requestVersion !== authVersion
                ) {
                    return;
                }

                console.error(
                    "Official authentication error:",
                    err
                );

                setOfficialId(null);

                setOfficialError(
                    err?.message ||
                    "Unable to identify the logged-in official."
                );

            } finally {

                if (
                    !cancelled &&
                    requestVersion === authVersion
                ) {

                    setOfficialLoading(false);

                }

            }

        }

        loadOfficial();

        return () => {

            cancelled = true;

            subscription.unsubscribe();

        };

    }, [supabase]);


    /* =================================================================
       FETCH OFFICIAL PROFILE

       Profile loading is separate from assignment ownership.
       A missing profile name will not affect Current Cases.
       ================================================================= */

    useEffect(() => {

        let cancelled = false;

        setOfficialName("");

        if (!officialId) return;

        async function loadOfficialProfile() {

            try {

                const {
                    data: profile,
                    error: profileError
                } = await supabase
                    .from("profiles")
                    .select(`
                        first_name,
                        last_name
                    `)
                    .eq("id", officialId)
                    .maybeSingle();

                if (profileError) {
                    throw profileError;
                }

                if (!cancelled && profile) {

                    setOfficialName(

                        [
                            profile.first_name,
                            profile.last_name
                        ]

                            .filter(Boolean)

                            .join(" ")

                    );

                }

            } catch (err) {

                if (!cancelled) {

                    console.error(
                        "Official profile error:",
                        err
                    );

                }

            }

        }

        loadOfficialProfile();

        return () => {

            cancelled = true;

        };

    }, [supabase, officialId]);


    /* =================================================================
       FETCH REPORTS
       ================================================================= */

    const fetchReports = useCallback(async () => {

        setLoading(true);

        setError("");

        try {

            const {
                data,
                error: fetchError
            } = await supabase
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
                .order("created_at", {
                    ascending: false
                });

            if (fetchError) {
                throw fetchError;
            }

            const reportList = data || [];


            /* ---------------------------------------------
               Collect In Progress Report IDs
               --------------------------------------------- */

            const activeReportIds = reportList

                .filter(report =>
                    report.status === "in_progress"
                )

                .map(report => report.id);

            let resolutionSubmissions = [];

            let rejectionSubmissions = [];


            /* ---------------------------------------------
               Fetch Official Submissions
               --------------------------------------------- */

            if (activeReportIds.length > 0) {

                const [
                    resolutionResult,
                    rejectionResult
                ] = await Promise.all([

                    supabase
                        .from("report_resolutions")
                        .select(`
                            id,
                            report_id,
                            submitted_by,
                            submitted_at,
                            approval_status,
                            reviewed_by,
                            reviewed_at,
                            review_explanation
                        `)
                        .in(
                            "report_id",
                            activeReportIds
                        ),

                    supabase
                        .from("report_rejections")
                        .select(`
                            id,
                            report_id,
                            rejected_by,
                            rejected_at,
                            approval_status,
                            reviewed_by,
                            reviewed_at,
                            review_explanation
                        `)
                        .in(
                            "report_id",
                            activeReportIds
                        )

                ]);

                if (resolutionResult.error) {

                    console.error(
                        "Resolution submissions error:",
                        resolutionResult.error
                    );

                    throw resolutionResult.error;

                }

                if (rejectionResult.error) {

                    console.error(
                        "Rejection submissions error:",
                        rejectionResult.error
                    );

                    throw rejectionResult.error;

                }

                resolutionSubmissions =
                    resolutionResult.data || [];

                rejectionSubmissions =
                    rejectionResult.data || [];

            }


            /* ---------------------------------------------
               Format Reports And Assignments
               --------------------------------------------- */

            const formattedReports = reportList.map(
                report => {

                    const activeAssignment =
                        report.report_assignments

                            ?.filter(assignment =>
                                assignment.unassigned_at === null
                            )

                            .sort((a, b) =>
                                getTimestamp(b.assigned_at) -
                                getTimestamp(a.assigned_at)
                            )[0];

                    const official =
                        activeAssignment?.profiles;

                    const assignedOfficialName =
                        official

                            ? [
                                official.first_name,
                                official.last_name
                            ]
                                .filter(Boolean)
                                .join(" ")

                            : null;


                    /* -------------------------------------
                       Submission Tracking
                       ------------------------------------- */

                    let pendingSubmission = null;

                    let returnedSubmission = null;

                    let submissionApprovalStatus = null;

                    let reviewExplanation = null;

                    let reviewedAt = null;

                    let latestSubmissionId = null;


                    /* -------------------------------------
                       Determine Latest Official Submission
                       ------------------------------------- */

                    if (
                        report.status === "in_progress" &&
                        activeAssignment
                    ) {

                        const assignedTime = getTimestamp(
                            activeAssignment.assigned_at
                        );


                        /* Latest Resolution Submission */

                        const latestResolution =
                            resolutionSubmissions

                                .filter(submission =>

                                    submission.report_id ===
                                        report.id &&

                                    submission.submitted_by ===
                                        activeAssignment.official_id &&

                                    getTimestamp(
                                        submission.submitted_at
                                    ) >= assignedTime

                                )

                                .sort((a, b) =>

                                    getTimestamp(
                                        b.submitted_at
                                    ) -

                                    getTimestamp(
                                        a.submitted_at
                                    ) ||

                                    String(b.id).localeCompare(
                                        String(a.id)
                                    )

                                )[0];


                        /* Latest Rejection Submission */

                        const latestRejection =
                            rejectionSubmissions

                                .filter(submission =>

                                    submission.report_id ===
                                        report.id &&

                                    submission.rejected_by ===
                                        activeAssignment.official_id &&

                                    getTimestamp(
                                        submission.rejected_at
                                    ) >= assignedTime

                                )

                                .sort((a, b) =>

                                    getTimestamp(
                                        b.rejected_at
                                    ) -

                                    getTimestamp(
                                        a.rejected_at
                                    ) ||

                                    String(b.id).localeCompare(
                                        String(a.id)
                                    )

                                )[0];


                        /* Determine Latest Submission */

                        const latestSubmission =
                            getLatestSubmission(
                                latestResolution,
                                latestRejection
                            );

                        if (latestSubmission) {

                            latestSubmissionId =
                                latestSubmission.id;

                            submissionApprovalStatus =
                                latestSubmission.approval_status;

                            reviewExplanation =
                                latestSubmission.review_explanation ||
                                null;

                            reviewedAt =
                                latestSubmission.reviewed_at ||
                                null;


                            /* Awaiting Approval */

                            if (
                                submissionApprovalStatus ===
                                "pending"
                            ) {

                                pendingSubmission =
                                    latestSubmission.submission_type;

                            }


                            /* Returned For Revision */

                            if (
                                submissionApprovalStatus ===
                                "rejected"
                            ) {

                                returnedSubmission =
                                    latestSubmission.submission_type;

                            }

                        }

                    }


                    /* -------------------------------------
                       Return Formatted Report
                       ------------------------------------- */

                    return {

                        ...report,

                        is_assigned:
                            Boolean(activeAssignment),

                        assigned_official:
                            assignedOfficialName,

                        assigned_official_id:
                            activeAssignment?.official_id ||
                            null,

                        pending_submission:
                            pendingSubmission,

                        returned_submission:
                            returnedSubmission,

                        submission_approval_status:
                            submissionApprovalStatus,

                        submission_review_explanation:
                            reviewExplanation,

                        submission_reviewed_at:
                            reviewedAt,

                        latest_submission_id:
                            latestSubmissionId

                    };

                }
            );

            setReports(formattedReports);


            /* Refresh Currently Opened Report */

            setSelectedReport(previous => {

                if (!previous) return null;

                const updatedReport =
                    formattedReports.find(
                        item => item.id === previous.id
                    );

                if (!updatedReport) {
                    return null;
                }

                return {
                    ...previous,
                    ...updatedReport
                };

            });

        } catch (fetchError) {

            console.error(
                "Overview reports fetch error:",
                fetchError
            );

            setError(
                fetchError?.message ||
                "Failed to load reports."
            );

        } finally {

            setLoading(false);

        }

    }, [supabase]);


    /* =================================================================
       INITIAL REPORT FETCH

       Wait until the authenticated official is identified.
       ================================================================= */

    useEffect(() => {

        if (officialLoading) return;

        if (!officialId) {

            setReports([]);

            setLoading(false);

            setSelectedReport(null);

            return;

        }

        fetchReports();

    }, [
        fetchReports,
        officialId,
        officialLoading
    ]);


    /* =================================================================
       REFRESH REPORTS WHEN RETURNING TO THE PAGE
       ================================================================= */

    useEffect(() => {

        if (!officialId) return;

        function handleWindowFocus() {

            if (!actionLock.current) {

                fetchReports();

            }

        }

        window.addEventListener(
            "focus",
            handleWindowFocus
        );

        return () => {

            window.removeEventListener(
                "focus",
                handleWindowFocus
            );

        };

    }, [fetchReports, officialId]);


    /* =================================================================
    STATISTICS - CURRENT MONTH REPORT COUNTS
    ================================================================= */

    const currentReportMonth = getCurrentReportMonth();

    const monthlyReports = useMemo(
        () => reports.filter(report =>
            isReportInMonth(
                report.created_at,
                currentReportMonth.key
            )
        ),
        [reports, currentReportMonth.key]
    );

    const pendingCount = useMemo(
        () => monthlyReports.filter(report =>
            report.status === "pending"
        ).length,
        [monthlyReports]
    );

    const inProgressCount = useMemo(
        () => monthlyReports.filter(report =>
            report.status === "in_progress"
        ).length,
        [monthlyReports]
    );

    const resolvedCount = useMemo(
        () => monthlyReports.filter(report =>
            report.status === "resolved"
        ).length,
        [monthlyReports]
    );

    const rejectedCount = useMemo(
        () => monthlyReports.filter(report =>
            report.status === "rejected"
        ).length,
        [monthlyReports]
    );


    /* =================================================================
       CASES - PENDING REPORTS ONLY

       Available to Barangay Officials for assignment.
       ================================================================= */

    const communityComplaints = useMemo(

        () => reports.filter(report =>

            report.report_type === "community_complaint" &&

            report.status === "pending"

        ),

        [reports]

    );

    const disasterReports = useMemo(

        () => reports.filter(report =>

            report.report_type === "disaster_report" &&

            report.status === "pending"

        ),

        [reports]

    );


    /* =================================================================
       CASES SEARCH
       ================================================================= */

    const filteredCommunityComplaints = useMemo(

        () => communityComplaints.filter(
            report =>
                matchesSearch(
                    report,
                    casesSearch
                )
        ),

        [communityComplaints, casesSearch]

    );

    const filteredDisasterReports = useMemo(

        () => disasterReports.filter(
            report =>
                matchesSearch(
                    report,
                    casesSearch
                )
        ),

        [disasterReports, casesSearch]

    );


    /* =================================================================
       CURRENT CASES - LOGGED-IN OFFICIAL ONLY

       Requirements:
       1. An authenticated official must exist.
       2. The report must be In Progress.
       3. The report must have an active assignment.
       4. The assigned official UUID must match
          the authenticated official's UUID.
       ================================================================= */

    const currentCases = useMemo(() => {

        if (
            officialLoading ||
            !officialId
        ) {

            return [];

        }

        return reports.filter(report =>

            report.status === "in_progress" &&

            report.is_assigned === true &&

            report.assigned_official_id === officialId &&

            !report.archived_at

        );

    }, [
        reports,
        officialId,
        officialLoading
    ]);


    /* =================================================================
       CURRENT CASES SEARCH

       Search only within the logged-in official's assignments.
       ================================================================= */

    const filteredCurrentCases = useMemo(

        () => currentCases.filter(
            report =>
                matchesSearch(
                    report,
                    currentCasesSearch
                )
        ),

        [currentCases, currentCasesSearch]

    );


    /* =================================================================
       RECENT REPORTS - ALL STATUSES
       ================================================================= */

    const recentReports = useMemo(

        () => reports.slice(0, 5),

        [reports]

    );


    /* =================================================================
       PREPARE REPORT
       ================================================================= */

    function prepareReport(report) {

        const latestReport =
            reports.find(
                item => item.id === report.id
            ) || report;

        return {

            ...latestReport,

            type:
                latestReport.report_type === "disaster_report"

                    ? "Disaster Report"

                    : "Community Complaint",

            is_assigned:
                Boolean(
                    latestReport.assigned_official_id ||
                    latestReport.is_assigned
                ),

            photos:
                latestReport.photos || [],

            resident:
                latestReport.resident || null

        };

    }


    function handleViewDetails(report) {

        setSelectedReport(
            prepareReport(report)
        );

    }


    /* =================================================================
       ACTION LOCK
       ================================================================= */

    function beginAction() {

        if (actionLock.current) {

            return false;

        }

        actionLock.current = true;

        setActionLoading(true);

        return true;

    }


    function endAction() {

        actionLock.current = false;

        setActionLoading(false);

    }


    /* =================================================================
       VALIDATE LOGGED-IN OFFICIAL
       ================================================================= */

    async function getAuthenticatedOfficial() {

        const {
            data: { user },
            error: authError
        } = await supabase.auth.getUser();

        if (authError) {
            throw authError;
        }

        if (!user) {

            throw new Error(
                "You must be logged in."
            );

        }

        const {
            data: profile,
            error: profileError
        } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .single();

        if (profileError) {
            throw profileError;
        }

        if (profile.role !== "admin") {

            throw new Error(
                "Only barangay officials can perform this action."
            );

        }


        /* Verify Actual Official Role */

        const {
            data: userRole,
            error: roleError
        } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", user.id)
            .maybeSingle();

        if (roleError) {
            throw roleError;
        }

        if (
            userRole?.role !== "barangay_official"
        ) {

            throw new Error(
                "Only Barangay Officials can manage case assignments and submit decisions."
            );

        }

        return user;

    }


    /* =================================================================
       CHECK ACTIVE ASSIGNMENT
       ================================================================= */

    async function getActiveAssignment(reportId) {

        const {
            data: assignment,
            error: assignmentError
        } = await supabase
            .from("report_assignments")
            .select(`
                id,
                official_id,
                assigned_at,
                unassigned_at
            `)
            .eq(
                "report_id",
                reportId
            )
            .is(
                "unassigned_at",
                null
            )
            .maybeSingle();

        if (assignmentError) {

            throw assignmentError;

        }

        return assignment || null;

    }


    /* =================================================================
       CHECK EXISTING PENDING SUBMISSION

       Returned submissions no longer prevent an official
       from submitting a revised resolution or rejection.
       ================================================================= */

    async function checkExistingSubmission(
        reportId,
        assignment
    ) {

        if (!assignment) return null;

        const [
            resolutionResult,
            rejectionResult
        ] = await Promise.all([

            supabase
                .from("report_resolutions")
                .select(`
                    id,
                    submitted_at,
                    approval_status
                `)
                .eq(
                    "report_id",
                    reportId
                )
                .eq(
                    "submitted_by",
                    assignment.official_id
                )
                .eq(
                    "approval_status",
                    "pending"
                )
                .gte(
                    "submitted_at",
                    assignment.assigned_at
                )
                .order("submitted_at", {
                    ascending: false
                })
                .order("id", {
                    ascending: false
                })
                .limit(1)
                .maybeSingle(),

            supabase
                .from("report_rejections")
                .select(`
                    id,
                    rejected_at,
                    approval_status
                `)
                .eq(
                    "report_id",
                    reportId
                )
                .eq(
                    "rejected_by",
                    assignment.official_id
                )
                .eq(
                    "approval_status",
                    "pending"
                )
                .gte(
                    "rejected_at",
                    assignment.assigned_at
                )
                .order("rejected_at", {
                    ascending: false
                })
                .order("id", {
                    ascending: false
                })
                .limit(1)
                .maybeSingle()

        ]);

        if (resolutionResult.error) {

            throw resolutionResult.error;

        }

        if (rejectionResult.error) {

            throw rejectionResult.error;

        }

        const latestPendingSubmission =
            getLatestSubmission(

                resolutionResult.data,

                rejectionResult.data

            );

        return (
            latestPendingSubmission?.submission_type ||
            null
        );

    }


    /* =================================================================
       VALIDATE RESOLUTION OR REJECTION SUBMISSION
       ================================================================= */

    async function validateOfficialSubmission(report) {

        if (!report?.id) {

            throw new Error(
                "Invalid report."
            );

        }

        const user =
            await getAuthenticatedOfficial();

        const {
            data: currentReport,
            error: reportError
        } = await supabase
            .from("reports")
            .select(`
                id,
                status,
                archived_at
            `)
            .eq(
                "id",
                report.id
            )
            .single();

        if (reportError) {

            throw reportError;

        }

        if (

            currentReport.status !== "in_progress" ||

            currentReport.archived_at

        ) {

            throw new Error(
                "Only active cases in progress can be submitted for review."
            );

        }

        const assignment =
            await getActiveAssignment(
                report.id
            );

        if (!assignment) {

            throw new Error(
                "This case has not been assigned yet."
            );

        }

        if (assignment.official_id !== user.id) {

            throw new Error(
                "Only the assigned official can submit this case."
            );

        }


        /* Only Pending Submissions Block Resubmission */

        const pendingSubmission =
            await checkExistingSubmission(
                report.id,
                assignment
            );

        if (pendingSubmission) {

            throw new Error(
                "This case already has a submission awaiting Super Admin approval."
            );

        }

        return {
            user,
            assignment
        };

    }


    /* =================================================================
       UPLOAD OFFICIAL SUPPORTING EVIDENCE
       ================================================================= */

    async function uploadSubmissionEvidence(
        reportId,
        officialId,
        file,
        submissionType
    ) {

        if (!file) return [];

        if (!ALLOWED_FILE_TYPES.includes(file.type)) {

            throw new Error(
                "Invalid file type. Only JPG, PNG, WEBP, and PDF are allowed."
            );

        }

        if (file.size > MAX_FILE_SIZE) {

            throw new Error(
                "File size must not exceed 30 MB."
            );

        }

        const safeFileName = file.name.replace(
            /[^a-zA-Z0-9._-]/g,
            "_"
        );

        const filePath =

            `${officialId}/${reportId}/` +

            `${submissionType}-${crypto.randomUUID()}-${safeFileName}`;

        const {
            data,
            error: uploadError
        } = await supabase.storage

            .from("report-attachments")

            .upload(
                filePath,
                file,
                {
                    cacheControl: "3600",
                    contentType: file.type,
                    upsert: false
                }
            );

        if (uploadError) {

            throw uploadError;

        }

        return [data.path];

    }


    /* =================================================================
       REMOVE FAILED SUBMISSION ATTACHMENTS
       ================================================================= */

    async function cleanupEvidence(paths) {

        if (!paths?.length) return;

        try {

            const {
                error: cleanupError
            } = await supabase.storage

                .from("report-attachments")

                .remove(paths);

            if (cleanupError) {

                console.error(
                    "Evidence cleanup error:",
                    cleanupError
                );

            }

        } catch (err) {

            console.error(
                "Evidence cleanup failed:",
                err
            );

        }

    }


    /* =================================================================
       ACCEPT CASE
       ================================================================= */

    async function handleAccept(report) {

        if (

            !report?.id ||

            actionLoading ||

            actionLock.current

        ) {

            return;

        }

        if (
            !(await caseDialogs.confirm("accept"))
        ) {

            return;

        }

        if (!beginAction()) return;

        try {

            const user =
                await getAuthenticatedOfficial();


            /* ---------------------------------------------
               Verify Current Report Status
               --------------------------------------------- */

            const {
                data: currentReport,
                error: reportError
            } = await supabase
                .from("reports")
                .select(`
                    id,
                    status,
                    archived_at
                `)
                .eq(
                    "id",
                    report.id
                )
                .single();

            if (reportError) {
                throw reportError;
            }

            if (

                currentReport.status !== "pending" ||

                currentReport.archived_at

            ) {

                throw new Error(
                    "This report is no longer available for assignment."
                );

            }


            /* ---------------------------------------------
               Check Existing Assignment
               --------------------------------------------- */

            const existing =
                await getActiveAssignment(
                    report.id
                );

            if (existing) {

                throw new Error(
                    "This case is already assigned."
                );

            }


            /* ---------------------------------------------
               Create Assignment For Logged-in Official
               --------------------------------------------- */

            const {
                data: assignment,
                error: assignError
            } = await supabase
                .from("report_assignments")
                .insert({

                    report_id:
                        report.id,

                    official_id:
                        user.id,

                    assigned_by:
                        user.id

                })
                .select()
                .single();

            if (assignError) {

                throw assignError;

            }


            /* ---------------------------------------------
               Set Report To In Progress
               --------------------------------------------- */

            const {
                data: updatedReports,
                error: updateError
            } = await supabase
                .from("reports")
                .update({

                    status:
                        "in_progress",

                    updated_at:
                        new Date().toISOString()

                })
                .eq(
                    "id",
                    report.id
                )
                .eq(
                    "status",
                    "pending"
                )
                .is(
                    "archived_at",
                    null
                )
                .select();

            if (

                updateError ||

                !updatedReports?.length

            ) {


                /* Roll Back Created Assignment */

                const {
                    error: rollbackError
                } = await supabase
                    .from("report_assignments")
                    .update({

                        unassigned_at:
                            new Date().toISOString()

                    })
                    .eq(
                        "id",
                        assignment.id
                    )
                    .is(
                        "unassigned_at",
                        null
                    );

                if (rollbackError) {

                    console.error(
                        "Assignment rollback error:",
                        rollbackError
                    );

                }

                throw updateError ||

                    new Error(
                        "Unable to update report status."
                    );

            }

            setSelectedReport(null);

            await fetchReports();

            caseDialogs.notify("accepted");

        } catch (acceptError) {

            console.error(
                "Accept case error:",
                acceptError
            );

            caseDialogs.notify("error", `Failed to accept case: ${acceptError.message}`);

        } finally {

            endAction();

        }

    }


    /* =================================================================
       WITHDRAW CASE
       ================================================================= */

    async function handleWithdraw(report) {

        if (

            !report?.id ||

            actionLoading ||

            actionLock.current

        ) {

            return;

        }

        if (
            !(await caseDialogs.confirm("withdraw"))
        ) {

            return;

        }

        if (!beginAction()) return;

        try {

            const user =
                await getAuthenticatedOfficial();

            const assignment =
                await getActiveAssignment(
                    report.id
                );

            if (!assignment) {

                throw new Error(
                    "No active assignment found."
                );

            }

            if (
                assignment.official_id !== user.id
            ) {

                throw new Error(
                    "You can only withdraw cases assigned to you."
                );

            }


            /* ---------------------------------------------
               Verify Current Report Status
               --------------------------------------------- */

            const {
                data: currentReport,
                error: reportError
            } = await supabase
                .from("reports")
                .select(`
                    id,
                    status,
                    archived_at
                `)
                .eq(
                    "id",
                    report.id
                )
                .single();

            if (reportError) {

                throw reportError;

            }

            if (

                currentReport.status !== "in_progress" ||

                currentReport.archived_at

            ) {

                throw new Error(
                    "This case can no longer be withdrawn."
                );

            }


            /* ---------------------------------------------
               Prevent Withdrawal During Approval
               --------------------------------------------- */

            const pendingSubmission =
                await checkExistingSubmission(
                    report.id,
                    assignment
                );

            if (pendingSubmission) {

                throw new Error(
                    "You cannot withdraw a case while it is awaiting Super Admin approval."
                );

            }


            /* ---------------------------------------------
               Close Assignment
               --------------------------------------------- */

            const withdrawnAt =
                new Date().toISOString();

            const {
                data: updatedAssignments,
                error: withdrawError
            } = await supabase
                .from("report_assignments")
                .update({

                    unassigned_at:
                        withdrawnAt

                })
                .eq(
                    "id",
                    assignment.id
                )
                .eq(
                    "official_id",
                    user.id
                )
                .is(
                    "unassigned_at",
                    null
                )
                .select();

            if (withdrawError) {

                throw withdrawError;

            }

            if (!updatedAssignments?.length) {

                throw new Error(
                    "Assignment could not be withdrawn."
                );

            }


            /* ---------------------------------------------
               Return Report To Pending
               --------------------------------------------- */

            const {
                data: updatedReports,
                error: updateError
            } = await supabase
                .from("reports")
                .update({

                    status:
                        "pending",

                    updated_at:
                        new Date().toISOString()

                })
                .eq(
                    "id",
                    report.id
                )
                .eq(
                    "status",
                    "in_progress"
                )
                .is(
                    "archived_at",
                    null
                )
                .select();

            if (

                updateError ||

                !updatedReports?.length

            ) {


                /* Restore Assignment If Possible */

                const {
                    data: latestReport
                } = await supabase
                    .from("reports")
                    .select(`
                        status,
                        archived_at
                    `)
                    .eq(
                        "id",
                        report.id
                    )
                    .maybeSingle();

                if (

                    latestReport?.status === "in_progress" &&

                    !latestReport.archived_at

                ) {

                    const replacement =
                        await getActiveAssignment(
                            report.id
                        );

                    if (!replacement) {

                        const {
                            error: rollbackError
                        } = await supabase
                            .from("report_assignments")
                            .update({

                                unassigned_at: null

                            })
                            .eq(
                                "id",
                                assignment.id
                            )
                            .eq(
                                "unassigned_at",
                                withdrawnAt
                            );

                        if (rollbackError) {

                            console.error(
                                "Withdrawal rollback error:",
                                rollbackError
                            );

                        }

                    }

                }

                throw updateError ||

                    new Error(
                        "Unable to update report status."
                    );

            }

            setSelectedReport(null);

            await fetchReports();

            caseDialogs.notify("withdrawn");

        } catch (withdrawError) {

            console.error(
                "Withdraw assignment error:",
                withdrawError
            );

            caseDialogs.notify("error", `Failed to withdraw assignment: ${withdrawError.message}`);

        } finally {

            endAction();

        }

    }


    /* =================================================================
       UPDATE LOCAL SUBMISSION INDICATOR
       ================================================================= */

    function updateLocalSubmission(
        reportId,
        submissionType
    ) {

        setReports(previous =>

            previous.map(item =>

                item.id === reportId

                    ? {

                        ...item,

                        pending_submission:
                            submissionType,

                        returned_submission:
                            null,

                        submission_approval_status:
                            "pending",

                        submission_review_explanation:
                            null,

                        submission_reviewed_at:
                            null,

                        latest_submission_id:
                            null

                    }

                    : item

            )

        );

    }


    /* =================================================================
       SUBMIT RESOLUTION FOR SUPER ADMIN APPROVAL

       The original report remains In Progress.
       ================================================================= */

    async function handleResolve(
        report,
        resolutionData
    ) {

        const resolutionDetails =
            resolutionData?.resolutionDetails?.trim();

        const attachedFile =
            resolutionData?.attachedFile || null;

        if (!resolutionDetails) {

            throw new Error(
                "Please provide the resolution details."
            );

        }

        if (!beginAction()) {

            throw new Error(
                "Another action is already in progress."
            );

        }

        let evidenceUrls = [];

        let submitted = false;

        try {


            /* ---------------------------------------------
               Validate Official And Report
               --------------------------------------------- */

            const {
                user
            } = await validateOfficialSubmission(
                report
            );


            /* ---------------------------------------------
               Upload Supporting Evidence
               --------------------------------------------- */

            evidenceUrls =
                await uploadSubmissionEvidence(
                    report.id,
                    user.id,
                    attachedFile,
                    "resolution"
                );


            /* ---------------------------------------------
               Recheck Assignment After Upload
               --------------------------------------------- */

            await validateOfficialSubmission(
                report
            );


            /* ---------------------------------------------
               Save Resolution Submission
               --------------------------------------------- */

            const {
                error: submissionError
            } = await supabase
                .from("report_resolutions")
                .insert({

                    report_id:
                        report.id,

                    resolution_details:
                        resolutionDetails,

                    evidence_urls:
                        evidenceUrls,

                    submitted_by:
                        user.id,

                    submitted_at:
                        new Date().toISOString(),

                    approval_status:
                        "pending",

                    reviewed_by:
                        null,

                    reviewed_at:
                        null,

                    review_explanation:
                        null

                });

            if (submissionError) {

                throw submissionError;

            }

            submitted = true;


            /* ---------------------------------------------
               Update Local Approval Indicator
               --------------------------------------------- */

            updateLocalSubmission(
                report.id,
                "resolution"
            );


            /* ---------------------------------------------
               Close Details And Refresh Reports
               --------------------------------------------- */

            setSelectedReport(null);

            await fetchReports();

            caseDialogs.notify("resolution");

        } catch (resolutionError) {

            if (!submitted) {

                await cleanupEvidence(
                    evidenceUrls
                );

            }

            console.error(
                "Resolution submission error:",
                resolutionError
            );

            throw resolutionError;

        } finally {

            endAction();

        }

    }


    /* =================================================================
       SUBMIT REJECTION FOR SUPER ADMIN APPROVAL

       The original report remains In Progress.
       ================================================================= */

    async function handleReject(
        report,
        rejectionData
    ) {

        const selectedReason =
            rejectionData?.rejectionReason?.trim();

        const rejectionReason =
            REJECTION_REASON_VALUES[selectedReason] ||

            (
                Object.values(
                    REJECTION_REASON_VALUES
                ).includes(selectedReason)

                    ? selectedReason

                    : null
            );

        const additionalDetails =
            rejectionData?.additionalDetails?.trim() ||
            "";

        const attachedFile =
            rejectionData?.attachedFile || null;

        if (!rejectionReason) {

            throw new Error(
                "Please provide a valid rejection reason."
            );

        }

        if (

            rejectionReason === "other" &&

            !additionalDetails

        ) {

            throw new Error(
                "Please provide additional rejection details."
            );

        }

        if (!beginAction()) {

            throw new Error(
                "Another action is already in progress."
            );

        }

        let attachmentUrls = [];

        let submitted = false;

        try {


            /* ---------------------------------------------
               Validate Official And Report
               --------------------------------------------- */

            const {
                user
            } = await validateOfficialSubmission(
                report
            );


            /* ---------------------------------------------
               Upload Supporting Evidence
               --------------------------------------------- */

            attachmentUrls =
                await uploadSubmissionEvidence(
                    report.id,
                    user.id,
                    attachedFile,
                    "rejection"
                );


            /* ---------------------------------------------
               Recheck Assignment After Upload
               --------------------------------------------- */

            await validateOfficialSubmission(
                report
            );


            /* ---------------------------------------------
               Save Rejection Request
               --------------------------------------------- */

            const {
                error: submissionError
            } = await supabase
                .from("report_rejections")
                .insert({

                    report_id:
                        report.id,

                    rejected_by:
                        user.id,

                    rejection_reason:
                        rejectionReason,

                    additional_details:
                        additionalDetails,

                    attachment_urls:
                        attachmentUrls,

                    rejected_at:
                        new Date().toISOString(),

                    approval_status:
                        "pending",

                    reviewed_by:
                        null,

                    reviewed_at:
                        null,

                    review_explanation:
                        null

                });

            if (submissionError) {

                throw submissionError;

            }

            submitted = true;


            /* ---------------------------------------------
               Update Local Approval Indicator
               --------------------------------------------- */

            updateLocalSubmission(
                report.id,
                "rejection"
            );


            /* ---------------------------------------------
               Close Details And Refresh Reports
               --------------------------------------------- */

            setSelectedReport(null);

            await fetchReports();

            caseDialogs.notify("rejection");

        } catch (rejectionError) {

            if (!submitted) {

                await cleanupEvidence(
                    attachmentUrls
                );

            }

            console.error(
                "Rejection submission error:",
                rejectionError
            );

            throw rejectionError;

        } finally {

            endAction();

        }

    }


    /* =================================================================
       VIEW RESIDENT PROFILE
       ================================================================= */

    function handleViewProfile(resident) {

        setSelectedResident(
            resident || {}
        );

        setIsResidentProfileOpen(true);

    }


    /* =================================================================
       MAIN JSX
       ================================================================= */

    return (

        <main className="admin-overview-page">


            {/* =============================================
                OVERVIEW WELCOME AND STATISTICS
                ============================================= */}

            <section className="overview-welcome-container">

                <h1>
                    Kumusta, Brgy. Off.{" "}
                    {officialName || "Official"}
                </h1>

                <p>
                    Manage your community reports and
                    monitor their progress.
                </p>

                <style>{`
                    .admin-overview-page
                    .overview-statistics > [data-status-link-card] {
                        transition: transform 160ms ease;
                    }

                    @media (hover: hover) and (pointer: fine) {
                        .admin-overview-page
                        .overview-statistics > [data-status-link-card]:hover {
                            transform: translateY(-3px);
                        }
                    }

                    .admin-overview-page
                    .overview-statistics > [data-status-link-card]:focus-within {
                        outline: 2px solid #347573;
                        outline-offset: 3px;
                    }

                    @media (prefers-reduced-motion: reduce) {
                        .admin-overview-page
                        .overview-statistics > [data-status-link-card] {
                            transition: none;
                        }

                        .admin-overview-page
                        .overview-statistics > [data-status-link-card]:hover {
                            transform: none;
                        }
                    }
                `}</style>

                <h2 className="overview-month-heading">
                    {currentReportMonth.monthName} Reports
                </h2>

                <div className="overview-statistics">

                    {/* =============================================
                        PENDING STATISTICS
                        ============================================= */}

                    <div
                        className="overview-statistics-pending"
                        data-status-link-card
                        style={{ position: "relative" }}
                    >

                        <Link
                            href="/admin/Records?status=pending"
                            aria-label="View pending report records"
                            title="View pending report records"
                            style={{
                                position: "absolute",
                                inset: 0,
                                zIndex: 1,
                                borderRadius: "inherit",
                                cursor: "pointer",
                                outlineOffset: "3px"
                            }}
                        />

                        <FontAwesomeIcon icon={faClock} />

                        <div>

                            <p>PENDING</p>

                            <h2>
                                <AnimatedCount
                                    value={pendingCount}
                                    enabled={!loading}
                                />
                            </h2>

                        </div>

                    </div>


                    {/* =============================================
                        IN PROGRESS STATISTICS
                        ============================================= */}

                    <div
                        className="overview-statistics-in-progress"
                        data-status-link-card
                        style={{ position: "relative" }}
                    >

                        <Link
                            href="/admin/Records?status=in_progress"
                            aria-label="View in progress report records"
                            title="View in progress report records"
                            style={{
                                position: "absolute",
                                inset: 0,
                                zIndex: 1,
                                borderRadius: "inherit",
                                cursor: "pointer",
                                outlineOffset: "3px"
                            }}
                        />

                        <FontAwesomeIcon icon={faSpinner} />

                        <div>

                            <p>IN PROGRESS</p>

                            <h2>
                                <AnimatedCount
                                    value={inProgressCount}
                                    enabled={!loading}
                                />
                            </h2>

                        </div>

                    </div>


                    {/* =============================================
                        RESOLVED STATISTICS
                        ============================================= */}

                    <div
                        className="overview-statistics-resolved"
                        data-status-link-card
                        style={{ position: "relative" }}
                    >

                        <Link
                            href="/admin/Records?status=resolved"
                            aria-label="View resolved report records"
                            title="View resolved report records"
                            style={{
                                position: "absolute",
                                inset: 0,
                                zIndex: 1,
                                borderRadius: "inherit",
                                cursor: "pointer",
                                outlineOffset: "3px"
                            }}
                        />

                        <FontAwesomeIcon icon={faCircleCheck} />

                        <div>

                            <p>RESOLVED</p>

                            <h2>
                                <AnimatedCount
                                    value={resolvedCount}
                                    enabled={!loading}
                                />
                            </h2>

                        </div>

                    </div>


                    {/* =============================================
                        REJECTED STATISTICS
                        ============================================= */}

                    <div
                        className="overview-statistics-rejected"
                        data-status-link-card
                        style={{ position: "relative" }}
                    >

                        <Link
                            href="/admin/Records?status=rejected"
                            aria-label="View rejected report records"
                            title="View rejected report records"
                            style={{
                                position: "absolute",
                                inset: 0,
                                zIndex: 1,
                                borderRadius: "inherit",
                                cursor: "pointer",
                                outlineOffset: "3px"
                            }}
                        />

                        <FontAwesomeIcon icon={faFileCircleXmark} />

                        <div>

                            <p>REJECTED</p>

                            <h2>
                                <AnimatedCount
                                    value={rejectedCount}
                                    enabled={!loading}
                                />
                            </h2>

                        </div>

                    </div>

                </div>

            </section>


            {/* =============================================
                CASES LAYOUT
                ============================================= */}

            <section className="overview-cases-layout">


                {/* =========================================
                    CURRENT CASES CONTAINER

                    LOGGED-IN OFFICIAL'S ASSIGNMENTS ONLY
                    ========================================= */}

                <div className="overview-current-cases-container">

                    <div className="overview-section-header">

                        <h2>
                            Current Cases
                        </h2>


                        {/* Current Cases Search */}

                        <div className="overview-search">

                            <input
                                type="search"
                                placeholder="Search..."
                                aria-label="Search your current cases"
                                value={currentCasesSearch}
                                disabled={
                                    officialLoading ||
                                    !officialId
                                }
                                onChange={event =>
                                    setCurrentCasesSearch(
                                        event.target.value
                                    )
                                }
                            />

                            <FontAwesomeIcon
                                icon={faMagnifyingGlass}
                            />

                        </div>

                    </div>


                    {/* Personal Current Cases Count */}

                    <div className="overview-current-cases-count">

                        <h2>

                            Total Cases:{" "}

                            {loading || officialLoading

                                ? "..."

                                : currentCases.length}

                        </h2>

                    </div>


                    {/* Personal Current Cases List */}

                    <div className="overview-current-cases-list">

                        {loading || officialLoading ? (

                            <p>

                                Loading your current cases...

                            </p>

                        ) : officialError ? (

                            <p
                                className="overview-error-message"
                                role="alert"
                            >

                                {officialError}

                            </p>

                        ) : !officialId ? (

                            <p>

                                Please log in to view
                                your assigned cases.

                            </p>

                        ) : error ? (

                            <p>

                                Unable to load your current cases.

                            </p>

                        ) : filteredCurrentCases.length > 0 ? (

                            filteredCurrentCases.map(
                                report => (

                                    <ReportCard
                                        key={report.id}
                                        report={report}
                                        isCurrentCase={true}
                                        onViewDetails={
                                            handleViewDetails
                                        }
                                    />

                                )
                            )

                        ) : (

                            <p>

                                {currentCasesSearch.trim()

                                    ? "No matching assigned cases found."

                                    : "You currently have no assigned cases."}

                            </p>

                        )}

                    </div>

                </div>

                {/* =========================================
                    CASES CONTAINER

                    PENDING REPORTS ONLY
                    ========================================= */}

                <div className="overview-cases-container">

                    <div className="overview-section-header">

                        <h2>
                            Cases
                        </h2>


                        {/* Cases Search */}

                        <div className="overview-search">

                            <input
                                type="search"
                                placeholder="Search..."
                                aria-label="Search cases"
                                value={casesSearch}
                                onChange={event =>
                                    setCasesSearch(
                                        event.target.value
                                    )
                                }
                            />

                            <FontAwesomeIcon
                                icon={faMagnifyingGlass}
                            />

                        </div>

                    </div>


                    {/* Case Categories */}

                    <div className="overview-case-categories">


                        {/* Community Complaints */}

                        <div className="overview-case-category">

                            <h3>
                                Community Complaints
                            </h3>

                            <div className="overview-case-list">

                                {loading || officialLoading ? (

                                    <p>
                                        Loading complaints...
                                    </p>

                                ) : filteredCommunityComplaints.length > 0 ? (

                                    filteredCommunityComplaints.map(
                                        report => (

                                            <ReportCard
                                                key={report.id}
                                                report={report}
                                                onViewDetails={
                                                    handleViewDetails
                                                }
                                            />

                                        )
                                    )

                                ) : (

                                    <p>

                                        {casesSearch.trim()

                                            ? "No matching community complaints found."

                                            : "No community complaints found."}

                                    </p>

                                )}

                            </div>

                        </div>


                        {/* Disaster Reports */}

                        <div className="overview-case-category">

                            <h3>
                                Disaster Reports
                            </h3>

                            <div className="overview-case-list">

                                {loading || officialLoading ? (

                                    <p>
                                        Loading disaster reports...
                                    </p>

                                ) : filteredDisasterReports.length > 0 ? (

                                    filteredDisasterReports.map(
                                        report => (

                                            <ReportCard
                                                key={report.id}
                                                report={report}
                                                onViewDetails={
                                                    handleViewDetails
                                                }
                                            />

                                        )
                                    )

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


            </section>


            {/* =============================================
                RECENT FILED COMPLAINTS / REPORTS
                ============================================= */}

            <section className="overview-recent-reports-container">

                <div className="overview-section-header">

                    <h2>

                        Recent Filed Complaints / Reports

                    </h2>

                </div>

                <div className="overview-recent-reports-list">

                    {loading || officialLoading ? (

                        <p>

                            Loading recent reports...

                        </p>

                    ) : recentReports.length > 0 ? (

                        recentReports.map(
                            report => (

                                <RecentReportCard
                                    key={report.id}
                                    report={report}
                                    onViewDetails={
                                        handleViewDetails
                                    }
                                />

                            )
                        )

                    ) : (

                        <p>

                            No reports submitted yet.

                        </p>

                    )}

                </div>

            </section>


            {/* =============================================
                ERROR MESSAGE
                ============================================= */}

            {error && (

                <p
                    className="overview-error-message"
                    role="alert"
                >

                    {error}

                </p>

            )}


            {/* =============================================
                REPORT DETAILS MODAL
                ============================================= */}

            {selectedReport && (

                <ReportDetailsModal

                    key={selectedReport.id}

                    report={selectedReport}

                    onClose={() => {

                        if (!actionLock.current) {

                            setSelectedReport(null);

                        }

                    }}

                    onAccept={handleAccept}

                    onWithdraw={handleWithdraw}

                    onResolve={handleResolve}

                    onReject={handleReject}

                    onViewProfile={handleViewProfile}

                />

            )}


            {/* =============================================
                RESIDENT PROFILE MODAL
                ============================================= */}

            {isResidentProfileOpen &&
                selectedResident && (

                <ResidentProfileModal

                    resident={selectedResident}

                    onClose={() => {

                        setIsResidentProfileOpen(false);

                        setSelectedResident(null);

                    }}

                    onViewDetails={report => {

                        setIsResidentProfileOpen(false);

                        setSelectedResident(null);

                        setSelectedReport(
                            prepareReport(report)
                        );

                    }}

                />

            )}

        <CaseActionDialog
                controller={caseDialogs}
            />

        </main>

    );

}
