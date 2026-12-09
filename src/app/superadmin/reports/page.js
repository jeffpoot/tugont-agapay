"use client";

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    useRef
} from "react";

import { createClient } from "@/lib/supabase/client";
import { matchesReportSearch } from "@/lib/reports/reportSearch";
import { attachReportReviewStatus } from "@/lib/reports/reviewStatus";

import SuperAdminFilter, {
    DEFAULT_FILTERS
} from "@/components/modals/superAdminFilter/page";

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
    faChevronRight
} from "@fortawesome/free-solid-svg-icons";


/* =========================================================
   CONFIGURATION
   ========================================================= */

const REPORTS_PER_PAGE = 10;


/* =========================================================
   SUPER ADMIN REPORT RECORDS
   ========================================================= */

export default function SuperAdminReportRecords() {

    const supabase = useMemo(
        () => createClient(),
        []
    );


    /* =====================================================
       REPORT STATES
       ===================================================== */

    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);


    /* =====================================================
       REVIEW TAB STATE
       ===================================================== */

    const [activeReviewTab, setActiveReviewTab] =
        useState("all");


    /* =====================================================
       FILTER STATES
       ===================================================== */

    const [showFilters, setShowFilters] =
        useState(false);

    const [filters, setFilters] = useState({
        ...DEFAULT_FILTERS
    });

    const [draftFilters, setDraftFilters] = useState({
        ...DEFAULT_FILTERS
    });


    /* =====================================================
       SELECTED REPORT
       ===================================================== */

    const [selectedReportId, setSelectedReportId] =
        useState(null);


    /* =====================================================
       CONFIRMATION MODAL STATES
       ===================================================== */

    const [actionModal, setActionModal] =
        useState(null);

    const [successModal, setSuccessModal] =
        useState(null);

    const [recommendedStatus, setRecommendedStatus] =
        useState(null);

    const [actionLoading, setActionLoading] =
        useState(false);

    const [actionError, setActionError] =
        useState("");

    const actionLock = useRef(false);


    /* =====================================================
       FETCH REPORT RECORDS
       ===================================================== */

    const fetchReports = useCallback(async () => {

        setLoading(true);
        setError("");

        try {

            const {
                data,
                error: reportError
            } = await supabase
                .from("reports")
                .select("*")
                .is("archived_at", null)
                .order("created_at", {
                    ascending: false
                });

            if (reportError) {
                throw reportError;
            }

            const reportList = data || [];


            /* Collect Unique Resident IDs */

            const residentIds = [
                ...new Set(
                    reportList
                        .map(report => report.resident_id)
                        .filter(Boolean)
                )
            ];

            let residentMap = new Map();


            /* Fetch Resident Information */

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

                if (residentError) {
                    throw residentError;
                }

                residentMap = new Map(
                    (residents || []).map(
                        resident => [
                            resident.id,
                            resident
                        ]
                    )
                );
            }


            /* Combine Reports With Resident Information */

            const formattedReports = reportList.map(
                report => {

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
                            report.submission_source === "walk_in"

                                ? report.walk_in_resident_name
                                    ?.trim() ||
                                    "Unknown Walk-in Resident"

                                : fullName ||
                                    "Unknown Resident",

                        resident: resident || null
                    };
                }
            );


            /* Attach Latest Valid Review Submission */

            const reportsWithReviewStatus =
                await attachReportReviewStatus(
                    supabase,
                    formattedReports
                );

            setReports(reportsWithReviewStatus);

        } catch (err) {

            console.error(
                "Report records error:",
                err
            );

            setError(
                err?.message ||
                "Unable to load report records."
            );

        } finally {

            setLoading(false);

        }

    }, [supabase]);


    /* =====================================================
       INITIAL REPORT FETCH
       ===================================================== */

    useEffect(() => {

        fetchReports();

    }, [fetchReports]);


    /* =====================================================
       SELECTED REPORT
       ===================================================== */

    const selectedReport = useMemo(() => {

        return reports.find(
            report =>
                report.id === selectedReportId
        ) || null;

    }, [
        reports,
        selectedReportId
    ]);


    /* =====================================================
       REVIEW DASHBOARD SUMMARY
       ===================================================== */

    const reviewSummary = useMemo(() => {

        return {

            total: reports.length,

            pending: reports.filter(report =>
                report.status === "in_progress" &&
                report.review_status === "pending"
            ).length,

            returned: reports.filter(report =>
                report.status === "in_progress" &&
                report.review_status === "returned"
            ).length

        };

    }, [reports]);


    /* =====================================================
       REVIEW TAB CONTROLS
       ===================================================== */

    function handleReviewTabChange(tab) {

        if (
            actionLock.current ||
            actionLoading ||
            actionModal
        ) {
            return;
        }

        setActiveReviewTab(tab);

        setCurrentPage(1);

        setSelectedReportId(null);

        setRecommendedStatus(null);

        setActionError("");

        setShowFilters(false);
    }


    /* =====================================================
       SEARCH, FILTER AND SORT
       ===================================================== */

    const filteredReports = useMemo(() => {

        const searchValue =
            search.trim().toLowerCase();

        let result = reports.filter(report => {


            /* Search Matching */

            const matchesSearch = matchesReportSearch(
                report,
                searchValue,
                [
                    report.resident_name,
                    report.priority,
                    report.priority?.replaceAll("_", " ")
                ]
            );


            /* Report Type Filter */

            const matchesType =
                !filters.type ||
                report.report_type === filters.type;


            /* Status Filter */

            const matchesStatus =
                !filters.status ||
                report.status === filters.status;


            /* Priority Filter */

            const matchesPriority =
                !filters.priority ||
                report.priority === filters.priority;


            /* Review Workflow Filter */

            const matchesReviewTab =
                activeReviewTab === "all" ||
                (
                    report.status === "in_progress" &&
                    report.review_status === activeReviewTab
                );

            return (
                matchesSearch &&
                matchesType &&
                matchesStatus &&
                matchesPriority &&
                matchesReviewTab
            );

        });


        /* Sort Reports */

        result.sort((a, b) => {

            const dateA = new Date(
                a.created_at
            ).getTime();

            const dateB = new Date(
                b.created_at
            ).getTime();


            /* Alphabetical: A-Z */

            if (filters.sort === "az") {

                return String(
                    a.title || ""
                ).localeCompare(
                    String(b.title || ""),
                    undefined,
                    {
                        sensitivity: "base"
                    }
                );

            }


            /* Alphabetical: Z-A */

            if (filters.sort === "za") {

                return String(
                    b.title || ""
                ).localeCompare(
                    String(a.title || ""),
                    undefined,
                    {
                        sensitivity: "base"
                    }
                );

            }


            /* Sort By Date */

            return filters.sort === "oldest"
                ? dateA - dateB
                : dateB - dateA;

        });

        return result;

    }, [
        reports,
        search,
        filters,
        activeReviewTab
    ]);


    /* =====================================================
       PAGINATION
       ===================================================== */

    const totalReports =
        filteredReports.length;

    const totalPages = Math.max(
        1,
        Math.ceil(
            totalReports / REPORTS_PER_PAGE
        )
    );

    const activePage = Math.max(
        1,
        Math.min(
            currentPage,
            totalPages
        )
    );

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


    /* Keep Current Page Within Valid Range */

    useEffect(() => {

        setCurrentPage(previous =>
            Math.max(
                1,
                Math.min(previous, totalPages)
            )
        );

    }, [totalPages]);


    /* =====================================================
       PAGINATION CONTROLS
       ===================================================== */

    function handlePreviousPage() {

        if (
            loading ||
            activePage <= 1
        ) {
            return;
        }

        setCurrentPage(activePage - 1);
    }

    function handleNextPage() {

        if (
            loading ||
            activePage >= totalPages
        ) {
            return;
        }

        setCurrentPage(activePage + 1);
    }


    /* =====================================================
       SEARCH CONTROL
       ===================================================== */

    function handleSearchChange(event) {

        setSearch(event.target.value);

        setCurrentPage(1);
    }


    /* =====================================================
       FILTER CONTROLS
       ===================================================== */

    function handleToggleFilters() {

        if (!showFilters) {

            setDraftFilters({
                ...filters
            });

        }

        setShowFilters(previous =>
            !previous
        );
    }

    function handleApplyFilters() {

        setFilters({
            ...draftFilters
        });

        setCurrentPage(1);

        setShowFilters(false);
    }

    function handleResetFilters() {

        setDraftFilters({
            ...DEFAULT_FILTERS
        });

        setFilters({
            ...DEFAULT_FILTERS
        });

        setCurrentPage(1);

        setShowFilters(false);
    }


    /* =====================================================
       REPORT PREVIEW CONTROLS
       ===================================================== */

    function handleViewDetails(report) {

        if (
            actionLock.current ||
            actionModal
        ) {
            return;
        }

        setSelectedReportId(report.id);

        setRecommendedStatus(null);

        setActionError("");

        setShowFilters(false);
    }

    function handleClosePreview() {

        if (
            actionLock.current ||
            actionModal
        ) {
            return;
        }

        setSelectedReportId(null);

        setRecommendedStatus(null);

        setActionError("");
    }


    /* =====================================================
       OPEN CONFIRMATION MODAL

       approve = Approve the official's decision.
       return  = Return the submission for revision.
       ===================================================== */

    function handleOpenAction(
        action,
        finalStatus
    ) {

        if (
            actionLock.current ||
            actionLoading ||
            actionModal ||
            !selectedReport
        ) {
            return;
        }


        /* Validate Report Status */

        if (
            selectedReport.status !== "in_progress" ||
            selectedReport.archived_at
        ) {

            setActionError(
                "Only active reports in progress can be reviewed."
            );

            return;
        }


        /* Validate Requested Action */

        if (
            !["approve", "return"].includes(action)
        ) {
            return;
        }


        /* Validate Recommended Final Status */

        if (
            !["resolved", "rejected"].includes(
                finalStatus
            )
        ) {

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

        if (
            actionLock.current ||
            actionLoading
        ) {
            return;
        }

        setActionModal(null);

        setRecommendedStatus(null);

        setActionError("");
    }


    /* =====================================================
       APPROVE REPORT

       Approves the official's recommendation.

       The original report becomes either:
       - Resolved
       - Rejected
       ===================================================== */

    async function handleFinalizeReport() {

        if (
            !selectedReport ||
            actionLoading ||
            actionLock.current ||
            actionModal !== "approve" ||
            !["resolved", "rejected"].includes(
                recommendedStatus
            )
        ) {
            return;
        }

        const reportId = selectedReport.id;

        const requestedStatus = recommendedStatus;

        actionLock.current = true;

        setActionLoading(true);

        setActionError("");

        let approvalCompleted = false;

        try {


            /* Finalize Report Through Supabase RPC */

            const {
                error: finalizeError
            } = await supabase.rpc(
                "finalize_report",
                {
                    p_report_id: reportId,
                    p_final_status: requestedStatus
                }
            );

            if (finalizeError) {
                throw finalizeError;
            }

            approvalCompleted = true;


            /* Fetch Actual Final Report Status */

            const {
                data: updatedReport,
                error: fetchError
            } = await supabase
                .from("reports")
                .select(`
                    id,
                    report_number,
                    report_reference,
                    title,
                    status
                `)
                .eq("id", reportId)
                .single();

            if (fetchError) {
                throw fetchError;
            }

            const actualFinalStatus = String(
                updatedReport?.status || ""
            )
                .trim()
                .toLowerCase();


            /* Verify Final Status */

            if (
                !["resolved", "rejected"].includes(
                    actualFinalStatus
                )
            ) {

                throw new Error(
                    "The approval completed, but the final report status could not be verified."
                );

            }


            /* Check Requested And Actual Status */

            if (
                requestedStatus !== actualFinalStatus
            ) {

                console.warn(
                    "Report status mismatch:",
                    {
                        requestedStatus,
                        actualFinalStatus
                    }
                );

            }


            /* Close Action Modal And Preview */

            setActionModal(null);

            setRecommendedStatus(null);

            setSelectedReportId(null);


            /* Display Actual Approved Outcome */

            setSuccessModal(actualFinalStatus);


            /* Refresh Records And Review Counters */

            await fetchReports();

        } catch (err) {

            console.error(
                "Report approval error:",
                err?.message || err,
                {
                    details: err?.details,
                    code: err?.code
                }
            );


            /* Approval Succeeded But Verification Failed */

            if (approvalCompleted) {

                setActionModal(null);

                setRecommendedStatus(null);

                setSelectedReportId(null);

                setActionError(
                    "The approval request succeeded, but its final status could not be verified. Please check the report records."
                );

                await fetchReports();

            } else {

                setActionError(
                    err?.message ||
                    "Unable to approve the official's submission."
                );

            }

        } finally {

            actionLock.current = false;

            setActionLoading(false);

        }
    }


    /* =====================================================
       RETURN REPORT FOR REVISION

       Returns the official's submission.

       IMPORTANT:
       This does not finalize or reject the original report.
       The original report remains In Progress.
       ===================================================== */

    async function handleReturnReport(explanation) {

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


        /* Validate Required Explanation */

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


            /* Return Submission Through Supabase RPC */

            const {
                error: returnError
            } = await supabase.rpc(
                "return_report_submission",
                {
                    p_report_id: reportId,
                    p_explanation: returnExplanation
                }
            );

            if (returnError) {
                throw returnError;
            }


            /* Close Action Modal And Preview */

            setActionModal(null);

            setRecommendedStatus(null);

            setSelectedReportId(null);


            /* Display Returned Submission Confirmation */

            setSuccessModal("returned");


            /* Refresh Records And Review Counters */

            await fetchReports();

        } catch (err) {

            console.error(
                "Return submission error:",
                err?.message || err,
                {
                    details: err?.details,
                    code: err?.code
                }
            );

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
       EMPTY STATE MESSAGE
       ===================================================== */

    const emptyMessage =
        search.trim() ||
        filters.type ||
        filters.status ||
        filters.priority

            ? "No matching reports found."

            : activeReviewTab === "pending"

                ? "No reports awaiting review."

                : activeReviewTab === "returned"

                    ? "No reports returned for revision."

                    : "No reports found.";


    /* =====================================================
       MAIN REPORT RECORDS INTERFACE
       ===================================================== */

    return (

        <main className="superadmin-reports">


            {/* =============================================
                REPORT RECORDS LAYOUT
                ============================================= */}

            <div
                className={`manage-reports-layout ${
                    selectedReport
                        ? "has-preview"
                        : ""
                }`}
            >


                {/* =========================================
                    REPORT RECORDS PANEL
                    ========================================= */}

                <div className="manage-reports-container">


                    {/* =====================================
                        PAGE HEADER
                        ===================================== */}

                    <div className="manage-reports-header">

                        <h1>
                            Report Records
                        </h1>

                        <p>
                            Manage, monitor, and review
                            submitted reports.
                        </p>

                    </div>


                    {/* =====================================
                        REVIEW DASHBOARD SUMMARY
                        ===================================== */}

                    <div
                        className="review-summary"
                        aria-label="Report review summary"
                        aria-live="polite"
                    >

                        {/* Total Reports */}

                        <div
                            className="review-summary-card"
                            data-kind="all"
                        >

                            <span>
                                Total Reports
                            </span>

                            <strong>
                                {loading || error
                                    ? "—"
                                    : reviewSummary.total}
                            </strong>

                        </div>


                        {/* Awaiting Review */}

                        <div
                            className="review-summary-card"
                            data-kind="pending"
                        >

                            <span>
                                Awaiting Review
                            </span>

                            <strong>
                                {loading || error
                                    ? "—"
                                    : reviewSummary.pending}
                            </strong>

                        </div>


                        {/* Returned Reports */}

                        <div
                            className="review-summary-card"
                            data-kind="returned"
                        >

                            <span>
                                Returned
                            </span>

                            <strong>
                                {loading || error
                                    ? "—"
                                    : reviewSummary.returned}
                            </strong>

                        </div>

                    </div>


                    {/* =====================================
                        REPORT REVIEW TABS
                        ===================================== */}

                    <div
                        className="review-tabs"
                        role="group"
                        aria-label="Report review filters"
                    >

                        {/* All Reports */}

                        <button
                            type="button"
                            aria-pressed={
                                activeReviewTab === "all"
                            }
                            disabled={
                                actionLoading ||
                                Boolean(actionModal)
                            }
                            onClick={() =>
                                handleReviewTabChange("all")
                            }
                        >

                            All Reports

                        </button>


                        {/* Awaiting Review */}

                        <button
                            type="button"
                            aria-pressed={
                                activeReviewTab === "pending"
                            }
                            disabled={
                                actionLoading ||
                                Boolean(actionModal)
                            }
                            onClick={() =>
                                handleReviewTabChange("pending")
                            }
                        >

                            Awaiting Review

                            {!loading && !error &&
                                ` (${reviewSummary.pending})`}

                        </button>


                        {/* Returned Reports */}

                        <button
                            type="button"
                            aria-pressed={
                                activeReviewTab === "returned"
                            }
                            disabled={
                                actionLoading ||
                                Boolean(actionModal)
                            }
                            onClick={() =>
                                handleReviewTabChange("returned")
                            }
                        >

                            Returned

                            {!loading && !error &&
                                ` (${reviewSummary.returned})`}

                        </button>

                    </div>


                    {/* =====================================
                        SEARCH AND FILTER CONTROLS
                        ===================================== */}

                    <div className="manage-reports-controls">


                        {/* Search Reports */}

                        <div className="manage-reports-search">

                            <input
                                type="search"
                                placeholder="Search name, reference no., date..."
                                aria-label="Search report records"
                                value={search}
                                onChange={handleSearchChange}
                            />

                            <FontAwesomeIcon
                                icon={faMagnifyingGlass}
                                aria-hidden="true"
                            />

                        </div>


                        {/* Filter Reports */}

                        <div className="manage-reports-filter-wrapper">

                            <button
                                type="button"

                                className={`manage-reports-filter-button ${
                                    showFilters
                                        ? "active"
                                        : ""
                                }`}

                                aria-expanded={showFilters}

                                onClick={handleToggleFilters}
                            >

                                <FontAwesomeIcon
                                    icon={faFilter}
                                    aria-hidden="true"
                                />

                                <span>
                                    Filters
                                </span>

                            </button>


                            {/* Filter Popup */}

                            <SuperAdminFilter

                                isOpen={showFilters}

                                draftFilters={draftFilters}

                                setDraftFilters={setDraftFilters}

                                onApply={handleApplyFilters}

                                onReset={handleResetFilters}

                                onClose={() =>
                                    setShowFilters(false)
                                }

                            />

                        </div>

                    </div>


                    {/* =====================================
                        REPORTS TABLE
                        ===================================== */}

                    <div className="manage-reports-table-container">

                        <table className="manage-reports-table">


                            {/* Table Header */}

                            <thead>

                                <tr>

                                    <th scope="col">
                                        Reference No.
                                    </th>

                                    <th scope="col">
                                        Report Title
                                    </th>

                                    <th scope="col">
                                        Resident
                                    </th>

                                    <th scope="col">
                                        Type
                                    </th>

                                    <th scope="col">
                                        Status
                                    </th>

                                    <th scope="col">
                                        Date
                                    </th>

                                    {!selectedReport && (

                                        <th scope="col">
                                            Action
                                        </th>

                                    )}

                                </tr>

                            </thead>


                            {/* Table Body */}

                            <tbody>


                                {/* Loading State */}

                                {loading ? (

                                    <tr>

                                        <td
                                            colSpan={
                                                selectedReport
                                                    ? 6
                                                    : 7
                                            }
                                            className="manage-reports-empty"
                                            role="status"
                                        >

                                            Loading reports...

                                        </td>

                                    </tr>


                                /* Error State */

                                ) : error ? (

                                    <tr>

                                        <td
                                            colSpan={
                                                selectedReport
                                                    ? 6
                                                    : 7
                                            }
                                            className="manage-reports-error"
                                        >

                                            <p role="alert">
                                                {error}
                                            </p>

                                            <button
                                                type="button"
                                                onClick={fetchReports}
                                            >

                                                Try Again

                                            </button>

                                        </td>

                                    </tr>


                                /* Empty State */

                                ) : paginatedReports.length === 0 ? (

                                    <tr>

                                        <td
                                            colSpan={
                                                selectedReport
                                                    ? 6
                                                    : 7
                                            }
                                            className="manage-reports-empty"
                                        >

                                            {emptyMessage}

                                        </td>

                                    </tr>


                                /* Report Records */

                                ) : (

                                    paginatedReports.map(
                                        report => (

                                            <ReportRow

                                                key={report.id}

                                                report={report}

                                                isSelected={
                                                    selectedReportId ===
                                                    report.id
                                                }

                                                hideAction={
                                                    Boolean(
                                                        selectedReport
                                                    )
                                                }

                                                onViewDetails={
                                                    handleViewDetails
                                                }

                                            />

                                        )
                                    )

                                )}

                            </tbody>

                        </table>

                    </div>


                    {/* =====================================
                        PAGINATION FOOTER
                        ===================================== */}

                    <div className="manage-reports-footer">


                        {/* Displayed Reports Range */}

                        <p>

                            Showing {firstReport}–{lastReport} of{" "}
                            {totalReports} reports

                        </p>


                        {/* Pagination Controls */}

                        <div
                            className="manage-reports-pagination"
                            role="navigation"
                            aria-label="Report records pagination"
                        >


                            {/* Previous Page */}

                            <button
                                type="button"

                                aria-label="Previous page"

                                title="Previous page"

                                disabled={
                                    activePage <= 1 ||
                                    loading
                                }

                                onClick={handlePreviousPage}
                            >

                                <FontAwesomeIcon
                                    icon={faChevronLeft}
                                    aria-hidden="true"
                                />

                            </button>


                            {/* Current Page Indicator */}

                            <span
                                className="manage-reports-page-label"
                                aria-live="polite"
                            >

                                Page {activePage} of {totalPages}

                            </span>


                            {/* Next Page */}

                            <button
                                type="button"

                                aria-label="Next page"

                                title="Next page"

                                disabled={
                                    activePage >= totalPages ||
                                    loading
                                }

                                onClick={handleNextPage}
                            >

                                <FontAwesomeIcon
                                    icon={faChevronRight}
                                    aria-hidden="true"
                                />

                            </button>

                        </div>

                    </div>

                </div>


                {/* =========================================
                    RIGHT-SIDE REPORT PREVIEW
                    ========================================= */}

                {selectedReport && (

                    <ReportPreview

                        key={selectedReport.id}

                        report={selectedReport}

                        onClose={handleClosePreview}


                        /* Return For Revision */

                        onReject={finalStatus =>
                            handleOpenAction(
                                "return",
                                finalStatus
                            )
                        }


                        /* Approve Official Submission */

                        onConfirm={finalStatus =>
                            handleOpenAction(
                                "approve",
                                finalStatus
                            )
                        }

                    />

                )}

            </div>


            {/* =============================================
                ACTION VALIDATION ERROR
                ============================================= */}

            {!actionModal && actionError && (

                <p
                    className="manage-reports-error"
                    role="alert"
                >

                    {actionError}

                </p>

            )}


            {/* =============================================
                RETURN FOR REVISION CONFIRMATION
                ============================================= */}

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


            {/* =============================================
                APPROVE REPORT CONFIRMATION
                ============================================= */}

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


            {/* =============================================
                RETURNED SUBMISSION SUCCESS MODAL
                ============================================= */}

            {successModal === "returned" && (

                <ReportRejectConfirmation

                    onClose={() =>
                        setSuccessModal(null)
                    }

                />

            )}


            {/* =============================================
                APPROVED SUBMISSION SUCCESS MODAL
                ============================================= */}

            {["resolved", "rejected"].includes(
                successModal
            ) && (

                <ReportResolvedConfirmation

                    finalStatus={successModal}

                    onClose={() =>
                        setSuccessModal(null)
                    }

                />

            )}

        </main>

    );
}