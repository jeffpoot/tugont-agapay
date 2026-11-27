
"use client";

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    useRef
} from "react";

import { createClient } from "@/lib/supabase/client";

import ReportRow from "@/components/superadmin/reportComponent/page";
import ReportPreview from "@/components/superadmin/reportPreview/page";
import ReportReject from "@/components/superadmin/reportreject/page";
import ReportRejectConfirmation from "@/components/superadmin/reportRejectConfirmation/page";
import ReportResolved from "@/components/superadmin/reportResolved/page";
import ReportResolvedConfirmation from "@/components/superadmin/reportResolvedConfirmation/page";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faMagnifyingGlass,
    faFilter,
    faChevronLeft,
    faChevronRight,
    faXmark
} from "@fortawesome/free-solid-svg-icons";

const REPORTS_PER_PAGE = 8;

const DEFAULT_FILTERS = {
    type: "",
    status: "",
    sort: "newest"
};

export default function SuperAdminReportRecords() {

    const supabase = useMemo(() => createClient(), []);

    // Report states
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);

    // Filter states
    const [showFilters, setShowFilters] = useState(false);

    const [filters, setFilters] = useState({
        ...DEFAULT_FILTERS
    });

    const [draftFilters, setDraftFilters] = useState({
        ...DEFAULT_FILTERS
    });

    // Selected report
    const [selectedReportId, setSelectedReportId] =
        useState(null);

    // Confirmation modal states
    const [actionModal, setActionModal] = useState(null);
    const [successModal, setSuccessModal] = useState(null);

    const [recommendedStatus, setRecommendedStatus] =
        useState(null);

    const [actionLoading, setActionLoading] =
        useState(false);

    const [actionError, setActionError] = useState("");

    const actionLock = useRef(false);


    /* =====================================================
       FETCH REPORT RECORDS
       ===================================================== */

    const fetchReports = useCallback(async () => {

        setLoading(true);
        setError("");

        try {

            const { data, error: reportError } = await supabase
                .from("reports")
                .select("*")
                .is("archived_at", null)
                .order("created_at", {
                    ascending: false
                });

            if (reportError) throw reportError;

            const reportList = data || [];

            // Collect unique resident IDs
            const residentIds = [
                ...new Set(
                    reportList
                        .map(report => report.resident_id)
                        .filter(Boolean)
                )
            ];

            let residentMap = new Map();

            // Fetch resident information
            if (residentIds.length > 0) {

                const {
                    data: residents,
                    error: residentError
                } = await supabase
                    .from("profiles")
                    .select(`
                        id,
                        first_name,
                        last_name,
                        profile_photo_url,
                        phone_number,
                        address
                    `)
                    .in("id", residentIds);

                if (residentError) throw residentError;

                residentMap = new Map(
                    (residents || []).map(resident => [
                        resident.id,
                        resident
                    ])
                );
            }

            // Combine reports with resident information
            const formattedReports = reportList.map(report => {

                const resident = residentMap.get(
                    report.resident_id
                );

                const fullName = [
                    resident?.first_name,
                    resident?.last_name
                ]
                    .filter(Boolean)
                    .join(" ")
                    .trim();

                return {
                    ...report,
                    resident_name:
                        fullName || "Unknown Resident",
                    resident: resident || null
                };
            });

            setReports(formattedReports);

        } catch (err) {

            console.error("Report records error:", err);

            setError(
                err?.message ||
                "Unable to load report records."
            );

        } finally {

            setLoading(false);

        }

    }, [supabase]);


    useEffect(() => {

        console.log("SUPER ADMIN REVIEW WORKFLOW V2 LOADED");

        fetchReports();

    }, [fetchReports]);


    /* =====================================================
       SELECTED REPORT
       ===================================================== */

    const selectedReport = useMemo(() => {

        return reports.find(
            report => report.id === selectedReportId
        ) || null;

    }, [reports, selectedReportId]);


    /* =====================================================
       SEARCH, FILTER AND SORT
       ===================================================== */

    const filteredReports = useMemo(() => {

        const searchValue = search.trim().toLowerCase();

        let result = reports.filter(report => {

            const reportTypeLabel =
                report.report_type === "disaster_report"
                    ? "Disaster Report"
                    : "Community Complaint";

            const searchableValues = [
                report.title,
                report.resident_name,
                report.report_number,
                report.category,
                report.location,
                reportTypeLabel,
                report.status?.replaceAll("_", " ")
            ];

            const matchesSearch =
                !searchValue ||
                searchableValues.some(value =>
                    String(value || "")
                        .toLowerCase()
                        .includes(searchValue)
                );

            const matchesType =
                !filters.type ||
                report.report_type === filters.type;

            const matchesStatus =
                !filters.status ||
                report.status === filters.status;

            return (
                matchesSearch &&
                matchesType &&
                matchesStatus
            );

        });

        result.sort((a, b) => {

            const dateA = new Date(a.created_at).getTime();
            const dateB = new Date(b.created_at).getTime();

            return filters.sort === "oldest"
                ? dateA - dateB
                : dateB - dateA;

        });

        return result;

    }, [reports, search, filters]);


    /* =====================================================
       PAGINATION
       ===================================================== */

    const totalReports = filteredReports.length;

    const totalPages = Math.max(
        1,
        Math.ceil(totalReports / REPORTS_PER_PAGE)
    );

    const activePage = Math.min(currentPage, totalPages);

    const startIndex =
        (activePage - 1) * REPORTS_PER_PAGE;

    const paginatedReports = filteredReports.slice(
        startIndex,
        startIndex + REPORTS_PER_PAGE
    );

    const firstReport = totalReports > 0
        ? startIndex + 1
        : 0;

    const lastReport = Math.min(
        startIndex + REPORTS_PER_PAGE,
        totalReports
    );

    const paginationNumbers = useMemo(() => {

        const visibleCount = Math.min(5, totalPages);

        const firstPage = Math.max(
            1,
            Math.min(
                activePage - 2,
                totalPages - visibleCount + 1
            )
        );

        return Array.from(
            { length: visibleCount },
            (_, index) => firstPage + index
        );

    }, [activePage, totalPages]);


    /* =====================================================
       FILTER CONTROLS
       ===================================================== */

    function handleToggleFilters() {

        if (!showFilters) {
            setDraftFilters({ ...filters });
        }

        setShowFilters(previous => !previous);
    }

    function handleApplyFilters() {

        setFilters({ ...draftFilters });
        setCurrentPage(1);
        setShowFilters(false);
    }

    function handleResetFilters() {

        setDraftFilters({ ...DEFAULT_FILTERS });
        setFilters({ ...DEFAULT_FILTERS });
        setCurrentPage(1);
        setShowFilters(false);
    }


    /* =====================================================
       REPORT PREVIEW CONTROLS
       ===================================================== */

    function handleViewDetails(report) {

        if (actionLock.current || actionModal) return;

        setSelectedReportId(report.id);
        setRecommendedStatus(null);
        setActionError("");
        setShowFilters(false);
    }

    function handleClosePreview() {

        if (actionLock.current || actionModal) return;

        setSelectedReportId(null);
        setRecommendedStatus(null);
        setActionError("");
    }


    /* =====================================================
       OPEN CONFIRMATION MODAL

       approve = approve the official's decision
       return  = return the official's submission
       ===================================================== */

    function handleOpenAction(action, finalStatus) {

        console.log("OPEN ACTION DEBUG:", {
            action,
            finalStatus,
            reportId: selectedReport?.id
        });

        if (
            actionLock.current ||
            actionLoading ||
            actionModal ||
            !selectedReport
        ) {
            return;
        }

        if (
            selectedReport.status !== "in_progress" ||
            selectedReport.archived_at
        ) {
            setActionError(
                "Only active reports in progress can be reviewed."
            );
            return;
        }

        if (!["approve", "return"].includes(action)) {
            return;
        }

        if (!["resolved", "rejected"].includes(finalStatus)) {

            setActionError(
                "No eligible official submission was found."
            );

            return;
        }

        setActionError("");
        setRecommendedStatus(finalStatus);
        setActionModal(action);
    }


    /* =====================================================
       CANCEL CONFIRMATION
       ===================================================== */

    function handleCancelAction() {

        if (actionLock.current || actionLoading) return;

        setActionModal(null);
        setRecommendedStatus(null);
        setActionError("");
    }


    /* =====================================================
       CONFIRM REPORT

       Approves the official's recommendation.
       The report becomes resolved or rejected.
       ===================================================== */

    async function handleFinalizeReport() {

        console.log("APPROVAL HANDLER DEBUG:", {
            actionModal,
            recommendedStatus,
            reportId: selectedReport?.id
        });

        if (
            !selectedReport ||
            actionLoading ||
            actionLock.current ||
            actionModal !== "approve" ||
            !["resolved", "rejected"].includes(recommendedStatus)
        ) {
            return;
        }

        const reportId = selectedReport.id;
        const finalStatus = recommendedStatus;

        actionLock.current = true;

        setActionLoading(true);
        setActionError("");

        try {

            console.log("Calling finalize_report RPC");

            const { error: finalizeError } =
                await supabase.rpc("finalize_report", {
                    p_report_id: reportId,
                    p_final_status: finalStatus
                });

            if (finalizeError) throw finalizeError;

            console.log("Report approved successfully");

            setActionModal(null);
            setRecommendedStatus(null);
            setSelectedReportId(null);

            setSuccessModal(finalStatus);

            await fetchReports();

        } catch (err) {

            console.error("Report approval error:", {
                message: err?.message,
                details: err?.details,
                code: err?.code
            });

            setActionError(
                err?.message ||
                "Unable to approve the official's submission."
            );

        } finally {

            actionLock.current = false;
            setActionLoading(false);

        }
    }


    /* =====================================================
       REJECT REPORT

       Returns the official's submission for revision.

       IMPORTANT:
       This function never calls finalize_report().
       The original report remains In Progress.
       ===================================================== */

    async function handleReturnReport(explanation) {

        console.log("RETURN HANDLER DEBUG:", {
            actionModal,
            recommendedStatus,
            reportId: selectedReport?.id,
            hasExplanation:
                typeof explanation === "string" &&
                Boolean(explanation.trim())
        });

        if (
            !selectedReport ||
            actionLoading ||
            actionLock.current ||
            actionModal !== "return"
        ) {
            return;
        }

        const returnExplanation =
            typeof explanation === "string"
                ? explanation.trim()
                : "";

        if (!returnExplanation) {

            setActionError(
                "Please provide a reason for returning this submission."
            );

            return;
        }

        const reportId = selectedReport.id;

        actionLock.current = true;

        setActionLoading(true);
        setActionError("");

        try {

            console.log(
                "Calling return_report_submission RPC"
            );

            const { error: returnError } =
                await supabase.rpc(
                    "return_report_submission",
                    {
                        p_report_id: reportId,
                        p_explanation: returnExplanation
                    }
                );

            if (returnError) throw returnError;

            console.log("Submission returned successfully");

            setActionModal(null);
            setRecommendedStatus(null);
            setSelectedReportId(null);

            // Returned is a success-modal state,
            // not an original report status.
            setSuccessModal("returned");

            await fetchReports();

        } catch (err) {

            console.error("Return submission error:", {
                message: err?.message,
                details: err?.details,
                code: err?.code
            });

            setActionError(
                err?.message ||
                "Unable to return the official's submission."
            );

        } finally {

            actionLock.current = false;
            setActionLoading(false);

        }
    }


    /* =====================================================
       MAIN JSX
       ===================================================== */

    return (

        <main className="superadmin-reports">

            {/* Page Header */}

            <div className="superadmin-reports-top-container">

                <h1>Report Records</h1>

                <p>
                    Final check and manage all community
                    reports from residents
                </p>

            </div>


            {/* Reports and Preview Layout */}

            <div
                className={`manage-reports-layout ${
                    selectedReport ? "preview-open" : ""
                }`}
            >

                {/* Reports Table Container */}

                <div className="manage-reports-container">

                    {/* Search and Filters */}

                    <div className="manage-reports-controls">

                        <div className="manage-reports-search">

                            <input
                                type="text"
                                id="superadmin-report-search"
                                name="reportSearch"
                                aria-label="Search reports"
                                placeholder="Search reports..."
                                value={search}
                                onChange={event => {
                                    setSearch(event.target.value);
                                    setCurrentPage(1);
                                }}
                            />

                            <FontAwesomeIcon
                                icon={faMagnifyingGlass}
                            />

                        </div>


                        {/* Filter Wrapper */}

                        <div className="manage-reports-filter-wrapper">

                            <button
                                type="button"
                                className="manage-reports-filter"
                                onClick={handleToggleFilters}
                                aria-expanded={showFilters}
                            >

                                <FontAwesomeIcon icon={faFilter} />

                                Filters

                            </button>


                            {/* Filter Popup */}

                            {showFilters && (

                                <div className="manage-reports-filter-popup">

                                    <div className="manage-filter-header">

                                        <h3>Filters</h3>

                                        <button
                                            type="button"
                                            aria-label="Close filters"
                                            onClick={() =>
                                                setShowFilters(false)
                                            }
                                        >

                                            <FontAwesomeIcon
                                                icon={faXmark}
                                            />

                                        </button>

                                    </div>


                                    {/* Sort By */}

                                    <div className="manage-filter-field">

                                        <label htmlFor="report-sort">
                                            Sort By
                                        </label>

                                        <select
                                            id="report-sort"
                                            name="reportSort"
                                            value={draftFilters.sort}
                                            onChange={event =>
                                                setDraftFilters(previous => ({
                                                    ...previous,
                                                    sort: event.target.value
                                                }))
                                            }
                                        >

                                            <option value="newest">
                                                Newest First
                                            </option>

                                            <option value="oldest">
                                                Oldest First
                                            </option>

                                        </select>

                                    </div>


                                    {/* Report Type */}

                                    <div className="manage-filter-field">

                                        <label htmlFor="report-type">
                                            Report Type
                                        </label>

                                        <select
                                            id="report-type"
                                            name="reportType"
                                            value={draftFilters.type}
                                            onChange={event =>
                                                setDraftFilters(previous => ({
                                                    ...previous,
                                                    type: event.target.value
                                                }))
                                            }
                                        >

                                            <option value="">
                                                All Types
                                            </option>

                                            <option value="community_complaint">
                                                Community Complaint
                                            </option>

                                            <option value="disaster_report">
                                                Disaster Report
                                            </option>

                                        </select>

                                    </div>


                                    {/* Status */}

                                    <div className="manage-filter-field">

                                        <label htmlFor="report-status">
                                            Status
                                        </label>

                                        <select
                                            id="report-status"
                                            name="reportStatus"
                                            value={draftFilters.status}
                                            onChange={event =>
                                                setDraftFilters(previous => ({
                                                    ...previous,
                                                    status: event.target.value
                                                }))
                                            }
                                        >

                                            <option value="">
                                                All Statuses
                                            </option>

                                            <option value="pending">
                                                Pending
                                            </option>

                                            <option value="in_progress">
                                                In Progress
                                            </option>

                                            <option value="resolved">
                                                Resolved
                                            </option>

                                            <option value="rejected">
                                                Rejected
                                            </option>

                                        </select>

                                    </div>


                                    {/* Filter Actions */}

                                    <div className="manage-filter-actions">

                                        <button
                                            type="button"
                                            onClick={handleResetFilters}
                                        >
                                            Reset
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleApplyFilters}
                                        >
                                            Apply Filters
                                        </button>

                                    </div>

                                </div>

                            )}

                        </div>

                    </div>


                    {/* Reports Table */}

                    <div className="manage-reports-table-container">

                        <table className="manage-reports-table">

                            <thead>

                                <tr>

                                    <th>#</th>
                                    <th>Report Title</th>
                                    <th>Resident</th>
                                    <th>Type</th>
                                    <th>Status</th>
                                    <th>Date</th>

                                    {!selectedReport && (
                                        <th>Action</th>
                                    )}

                                </tr>

                            </thead>

                            <tbody>

                                {loading ? (

                                    <tr>

                                        <td
                                            colSpan={selectedReport ? 6 : 7}
                                            className="manage-reports-empty"
                                        >
                                            Loading reports...
                                        </td>

                                    </tr>

                                ) : error ? (

                                    <tr>

                                        <td
                                            colSpan={selectedReport ? 6 : 7}
                                            className="manage-reports-error"
                                        >

                                            <p>{error}</p>

                                            <button
                                                type="button"
                                                onClick={fetchReports}
                                            >
                                                Try Again
                                            </button>

                                        </td>

                                    </tr>

                                ) : paginatedReports.length === 0 ? (

                                    <tr>

                                        <td
                                            colSpan={selectedReport ? 6 : 7}
                                            className="manage-reports-empty"
                                        >
                                            No reports found.
                                        </td>

                                    </tr>

                                ) : (

                                    paginatedReports.map(report => (

                                        <ReportRow
                                            key={report.id}
                                            report={report}
                                            isSelected={
                                                selectedReportId === report.id
                                            }
                                            hideAction={
                                                Boolean(selectedReport)
                                            }
                                            onViewDetails={handleViewDetails}
                                        />

                                    ))

                                )}

                            </tbody>

                        </table>

                    </div>


                    {/* Pagination Footer */}

                    <div className="manage-reports-footer">

                        <p>
                            Showing {firstReport}-{lastReport} of{" "}
                            {totalReports} reports
                        </p>

                        <div className="manage-reports-pagination">

                            {/* Previous Page */}

                            <button
                                type="button"
                                aria-label="Previous page"
                                disabled={
                                    activePage <= 1 || loading
                                }
                                onClick={() =>
                                    setCurrentPage(activePage - 1)
                                }
                            >

                                <FontAwesomeIcon
                                    icon={faChevronLeft}
                                />

                            </button>


                            {/* Page Numbers */}

                            {paginationNumbers.map(page => (

                                <button
                                    type="button"
                                    key={page}
                                    className={
                                        activePage === page
                                            ? "active"
                                            : ""
                                    }
                                    aria-current={
                                        activePage === page
                                            ? "page"
                                            : undefined
                                    }
                                    disabled={loading}
                                    onClick={() =>
                                        setCurrentPage(page)
                                    }
                                >
                                    {page}
                                </button>

                            ))}


                            {/* Next Page */}

                            <button
                                type="button"
                                aria-label="Next page"
                                disabled={
                                    activePage >= totalPages ||
                                    loading
                                }
                                onClick={() =>
                                    setCurrentPage(activePage + 1)
                                }
                            >

                                <FontAwesomeIcon
                                    icon={faChevronRight}
                                />

                            </button>

                        </div>

                    </div>

                </div>


                {/* Right-Side Report Preview */}

                {selectedReport && (

                    <ReportPreview
                        key={selectedReport.id}
                        report={selectedReport}
                        onClose={handleClosePreview}

                        onReject={finalStatus =>
                            handleOpenAction(
                                "return",
                                finalStatus
                            )
                        }

                        onConfirm={finalStatus =>
                            handleOpenAction(
                                "approve",
                                finalStatus
                            )
                        }
                    />

                )}

            </div>


            {/* Action Validation Error */}

            {!actionModal && actionError && (

                <p
                    className="manage-reports-error"
                    role="alert"
                >
                    {actionError}
                </p>

            )}


            {/* Reject Report Confirmation Modal */}

            {actionModal === "return" && selectedReport && (

                <ReportReject
                    report={selectedReport}
                    recommendedStatus={recommendedStatus}
                    onCancel={handleCancelAction}
                    onConfirm={handleReturnReport}
                    loading={actionLoading}
                    error={actionError}
                />

            )}


            {/* Confirm Report Modal */}

            {actionModal === "approve" && selectedReport && (

                <ReportResolved
                    report={selectedReport}
                    recommendedStatus={recommendedStatus}
                    onCancel={handleCancelAction}
                    onConfirm={handleFinalizeReport}
                    loading={actionLoading}
                    error={actionError}
                />

            )}


            {/* Returned Submission Success Modal */}

            {successModal === "returned" && (

                <ReportRejectConfirmation
                    onClose={() => setSuccessModal(null)}
                />

            )}


            {/* Approved Submission Success Modal */}

            {["resolved", "rejected"].includes(successModal) && (

                <ReportResolvedConfirmation
                    finalStatus={successModal}
                    onClose={() => setSuccessModal(null)}
                />

            )}

        </main>
    );
}
