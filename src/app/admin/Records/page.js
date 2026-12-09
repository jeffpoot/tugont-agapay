"use client";

import "@/app/style/admin.css";

import {
    Suspense,
    useState,
    useEffect,
    useMemo,
    useRef,
    useCallback
} from "react";

import { usePathname, useSearchParams, useRouter } from "next/navigation";

import { createClient } from "@/lib/supabase/client";

import RecordsAdminFilter, {
    DEFAULT_RECORD_FILTERS
} from "@/components/modals/Records_AdminFilter/page";
import {
    getReportReference,
    matchesReportSearch
} from "@/lib/reports/reportSearch";
import ReportDetailsModal from "@/components/modals/Admin/DetailedReportModal/page";

import ResidentProfileModal from "@/components/modals/Admin/ResidentProfileModal/page";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faMagnifyingGlass,
    faFilter,
    faEye,
    faChevronLeft,
    faChevronRight,
    faSpinner,
    faFileLines,
    faCircleExclamation
} from "@fortawesome/free-solid-svg-icons";


/* =========================================================
   REPORT LABELS
   ========================================================= */

const statusLabels = {
    pending: "Pending",
    in_progress: "In Progress",
    rejected: "Rejected",
    resolved: "Resolved"
};

const typeLabels = {
    community_complaint: "Community Complaint",
    disaster_report: "Disaster Report"
};

const priorityLabels = {
    urgent: "Urgent",
    attention_needed: "Attention Needed",
    non_urgent: "Non-Urgent"
};

const RECORDS_PER_PAGE = 10;


/* =========================================================
   NORMALIZE REPORT VALUES
   ========================================================= */

function normalizeValue(value) {

    return String(value ?? "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

}


/* =========================================================
   FORMAT REPORT DATE
   ========================================================= */

function formatDate(date) {

    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "—";
    }

    return parsedDate.toLocaleDateString("en-PH", {
        month: "2-digit",
        day: "2-digit",
        year: "numeric",
        timeZone: "Asia/Manila"
    });

}


/* =========================================================
   GET PHILIPPINE DATE
   ========================================================= */

function getPhilippineDate(date) {

    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "";
    }

    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Manila",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(parsedDate);

    const year = parts.find(
        part => part.type === "year"
    )?.value;

    const month = parts.find(
        part => part.type === "month"
    )?.value;

    const day = parts.find(
        part => part.type === "day"
    )?.value;

    return `${year}-${month}-${day}`;

}


/* =========================================================
   GET REPORT TYPE
   ========================================================= */

function getReportType(report) {

    return normalizeValue(
        report.report_type || report.type
    );

}


/* =========================================================
   GET REPORT TYPE LABEL
   ========================================================= */

function getReportTypeLabel(report) {

    const type = getReportType(report);

    return (
        typeLabels[type] ||
        report.report_type ||
        report.type ||
        "—"
    );

}


/* =========================================================
   GET ACTION TAKEN
   ========================================================= */

function getActionTaken(report) {

    if (report.action_taken) {
        return report.action_taken;
    }

    switch (report.status) {

        case "pending":

            return "Awaiting review";

        case "in_progress":

            return "Report is being processed";

        case "resolved":

            return "Resolution approved by the Barangay Captain";

        case "rejected":

            return "Rejection approved by the Barangay Captain";

        default:

            return "No action recorded";

    }

}


/* =========================================================
   REPORT RECORDS PAGE
   ========================================================= */

export default function ReportRecords(props) {
    return (
        <Suspense fallback={<main className="report-records-page"><p>Loading report records...</p></main>}>
            <ReportRecordsContent {...props} />
        </Suspense>
    );
}

function ReportRecordsContent({ onViewDetails }) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const rawStatus = normalizeValue(searchParams.get("status"));
    const urlStatus = Object.prototype.hasOwnProperty.call(statusLabels, rawStatus) ? rawStatus : "";
    const rawSort = searchParams.get("sort");
    const urlSort = ["Newest", "Oldest", "A-Z"].includes(rawSort) ? rawSort : "Newest";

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


    /* =====================================================
       FILTER STATES
       ===================================================== */

    const [showRecordsFilter, setShowRecordsFilter] =
        useState(false);

    const appliedFilters = useMemo(() => ({
        ...DEFAULT_RECORD_FILTERS,
        sort: urlSort,
        status: urlStatus
    }), [urlSort, urlStatus]);

    // The URL is the single source of truth for the active filters.
    function updateFilterURL(filters) {
        const params = new URLSearchParams(searchParams.toString());
        const status = normalizeValue(filters.status);
        if (Object.prototype.hasOwnProperty.call(statusLabels, status)) {
            params.set("status", status);
        } else {
            params.delete("status");
        }
        if (["Oldest", "A-Z"].includes(filters.sort)) {
            params.set("sort", filters.sort);
        } else {
            params.delete("sort");
        }
        const query = params.toString();
        router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }

    const recordsFilterButtonRef = useRef(null);


    /* =====================================================
       PAGINATION STATES
       ===================================================== */

    const [currentPage, setCurrentPage] = useState(1);


    /* =====================================================
       MODAL STATES
       ===================================================== */

    const [selectedReport, setSelectedReport] =
        useState(null);

    const [selectedResident, setSelectedResident] =
        useState(null);


    /* =====================================================
       FETCH REPORTS FROM SUPABASE
       ===================================================== */

    const fetchReports = useCallback(async () => {

        setLoading(true);

        setError("");

        try {

            const PAGE_SIZE = 500;

            let offset = 0;

            let allReports = [];

            while (true) {

                const { data, error: fetchError } =
                    await supabase
                        .from("reports")
                        .select("*")
                        .is("archived_at", null)
                        .order("created_at", {
                            ascending: false
                        })
                        .order("id", {
                            ascending: false
                        })
                        .range(
                            offset,
                            offset + PAGE_SIZE - 1
                        );

                if (fetchError) {

                    throw fetchError;

                }

                const batch = data || [];

                allReports = [
                    ...allReports,
                    ...batch
                ];

                if (batch.length < PAGE_SIZE) {

                    break;

                }

                offset += PAGE_SIZE;

            }

            setReports(allReports);

        } catch (err) {

            console.error(
                "Error fetching report records:",
                err
            );

            setError(
                err.message ||
                "Unable to load report records."
            );

        } finally {

            setLoading(false);

        }

    }, [supabase]);


    /* =====================================================
       INITIAL FETCH
       ===================================================== */

    useEffect(() => {

        fetchReports();

    }, [fetchReports]);


    /* =====================================================
       SEARCH, STATUS FILTER AND SORTING
       ===================================================== */

    // Open the report linked by a notification, independently of list filters.
    const requestedReportId = searchParams.get("reportId");
    const notificationId = searchParams.get("notificationId");
    const [notificationError, setNotificationError] = useState("");
    useEffect(() => {
        if (!requestedReportId) return;
        let active = true;
        async function openNotificationReport() {
            setNotificationError("");
            setSelectedReport(null);
            try {
                const { data: { user }, error: authError } = await supabase.auth.getUser();
                if (authError || !user) throw new Error("Please log in again.");
                let query = supabase.from("reports").select("*")
                    .eq("id", requestedReportId).is("archived_at", null);
                const { data, error: reportError } = await query.maybeSingle();
                if (reportError || !data) throw new Error("This report is unavailable or you do not have access to it.");
                if (active) setSelectedReport(data);
            } catch (err) {
                if (active) setNotificationError(err.message || "Unable to open the linked report.");
            }
        }
        openNotificationReport();
        return () => { active = false; };
    }, [requestedReportId, notificationId, supabase]);

    function closeNotificationReport() {
        setSelectedReport(null);
        setNotificationError("");
        if (requestedReportId) {
            const params = new URLSearchParams(searchParams.toString());
            params.delete("reportId");
            params.delete("notificationId");
            const query = params.toString();
            router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
        }
    }

    const filteredReports = useMemo(() => {

        const searchTerm =
            search.trim().toLowerCase();

        let result = [...reports];


        /* -------------------------------------------------
           SEARCH REPORTS
           ------------------------------------------------- */

        if (searchTerm) {

            result = result.filter(report => {

                if (
                    matchesReportSearch(
                        report,
                        searchTerm,
                        [
                            report.submission_source,
                            report.submission_source === "walk_in"
                                ? "Walk-in"
                                : report.submission_source === "online"
                                    ? "Online"
                                    : "",
                            report.walk_in_resident_name,
                            getActionTaken(report)
                        ]
                    )
                ) {
                    return true;
                }

                const searchableValues = [

                    report.report_number,

                    report.report_number
                        ? `#${report.report_number}`
                        : "",

                    report.title,

                    report.description,

                    report.category,

                    report.location,

                    report.report_type,

                    getReportTypeLabel(report),

                    statusLabels[report.status],

                    priorityLabels[
                        normalizeValue(report.priority)
                    ],

                    getActionTaken(report),

                    formatDate(report.created_at),

                    getPhilippineDate(report.created_at)

                ];

                return searchableValues.some(value =>

                    String(value ?? "")
                        .toLowerCase()
                        .includes(searchTerm)

                );

            });

        }


        /* -------------------------------------------------
           STATUS FILTER
           ------------------------------------------------- */

        if (appliedFilters.status) {

            result = result.filter(report =>

                normalizeValue(report.status) ===
                normalizeValue(appliedFilters.status)

            );

        }


        /* -------------------------------------------------
           SORT REPORTS
           ------------------------------------------------- */

        result.sort((a, b) => {

            const dateA =
                new Date(a.created_at).getTime() || 0;

            const dateB =
                new Date(b.created_at).getTime() || 0;


            /* Alphabetical Sorting */

            if (appliedFilters.sort === "A-Z") {

                const titleComparison =
                    String(a.title || "").localeCompare(
                        String(b.title || ""),
                        undefined,
                        {
                            sensitivity: "base",
                            numeric: true
                        }
                    );

                return titleComparison || dateB - dateA;

            }


            /* Oldest Reports First */

            if (appliedFilters.sort === "Oldest") {

                return dateA - dateB;

            }


            /* Newest Reports First */

            return dateB - dateA;

        });


        return result;

    }, [reports, search, appliedFilters]);


    /* =====================================================
       ACTIVE FILTER COUNTER
       ===================================================== */

    const activeFilterCount = useMemo(() => {

        let count = 0;

        if (appliedFilters.sort !== "Newest") {

            count++;

        }

        if (appliedFilters.status) {

            count++;

        }

        return count;

    }, [appliedFilters]);


    /* =====================================================
       RESET PAGINATION WHEN FILTERS CHANGE
       ===================================================== */

    useEffect(() => {

        setCurrentPage(1);

    }, [search, appliedFilters]);


    /* =====================================================
       PAGINATION CALCULATIONS
       ===================================================== */

    const totalPages = Math.max(

        1,

        Math.ceil(
            filteredReports.length /
            RECORDS_PER_PAGE
        )

    );

    const safeCurrentPage = Math.min(
        currentPage,
        totalPages
    );

    const startIndex =
        (safeCurrentPage - 1) * RECORDS_PER_PAGE;

    const endIndex =
        startIndex + RECORDS_PER_PAGE;


    const paginatedReports = useMemo(() => {

        return filteredReports.slice(
            startIndex,
            endIndex
        );

    }, [filteredReports, startIndex, endIndex]);


    /* =====================================================
       KEEP CURRENT PAGE WITHIN VALID RANGE
       ===================================================== */

    useEffect(() => {

        if (currentPage > totalPages) {

            setCurrentPage(totalPages);

        }

    }, [currentPage, totalPages]);


    /* =====================================================
       PAGINATION HANDLERS
       ===================================================== */

    function handlePreviousPage() {

        setCurrentPage(previous =>

            Math.max(1, previous - 1)

        );

    }


    function handleNextPage() {

        setCurrentPage(previous =>

            Math.min(totalPages, previous + 1)

        );

    }


    /* =====================================================
       VIEW REPORT DETAILS
       ===================================================== */

    function handleViewDetails(report) {

        if (typeof onViewDetails === "function") {

            onViewDetails(report);

            return;

        }

        setSelectedReport(report);

    }


    /* =====================================================
       CLOSE REPORT DETAILS
       ===================================================== */

    function handleCloseDetails() {

        closeNotificationReport();

    }


    /* =====================================================
       VIEW RESIDENT PROFILE
       ===================================================== */

    function handleViewResidentProfile(resident) {

        setSelectedResident(resident);

    }


    /* =====================================================
       APPLY RECORDS FILTER
       ===================================================== */

    function handleApplyFilters(newFilters) {

        updateFilterURL({

            sort: newFilters.sort || "Newest",

            status: newFilters.status || ""

        });

        setCurrentPage(1);

        setShowRecordsFilter(false);

    }


    /* =====================================================
       CLEAR ALL FILTERS
       ===================================================== */

    function handleClearFilters() {

        updateFilterURL({
            ...DEFAULT_RECORD_FILTERS
        });

        setSearch("");

        setCurrentPage(1);

    }


    /* =====================================================
       PAGE CONTENT
       ===================================================== */

    return (

        <main className="report-records-page">


            {/* =============================================
                PAGE HEADER
                ============================================= */}

            <div className="report-records-header">

                <h1>Report Records</h1>

                <p>
                    Designated records of every report:
                    when it was filed, what it was about,
                    and the action taken to resolve it.
                </p>

            </div>


            {/* =============================================
                SEARCH AND FILTER CONTROLS
                ============================================= */}

            <div className="report-records-controls">


                {/* SEARCH BAR */}

                <div className="report-records-search">

                    <input
                        type="text"
                        placeholder="Search reference, report, date or source..."                        value={search}
                        onChange={event =>
                            setSearch(event.target.value)
                        }
                        aria-label="Search report records"
                    />

                    <FontAwesomeIcon
                        icon={faMagnifyingGlass}
                    />

                </div>


                {/* =========================================
                    RECORDS FILTER BUTTON
                    ========================================= */}

                <div className="RecordsAdminFilter-wrapper">

                    <button
                        ref={recordsFilterButtonRef}
                        type="button"
                        className="report-records-filter"
                        aria-expanded={showRecordsFilter}
                        aria-haspopup="dialog"
                        onClick={() =>

                            setShowRecordsFilter(
                                previous => !previous
                            )

                        }
                    >

                        {activeFilterCount > 0
                            ? `Filter (${activeFilterCount})`
                            : "All Status"}

                        <FontAwesomeIcon icon={faFilter} />

                    </button>


                    {/* RECORDS FILTER POPUP */}

                    <RecordsAdminFilter
                        isOpen={showRecordsFilter}
                        filters={appliedFilters}
                        anchorRef={recordsFilterButtonRef}
                        onClose={() =>

                            setShowRecordsFilter(false)

                        }
                        onApply={handleApplyFilters}
                    />

                </div>

            </div>


            {/* =============================================
                ERROR MESSAGE
                ============================================= */}

            {error && (

                <div className="overview-error-message">

                    <FontAwesomeIcon
                        icon={faCircleExclamation}
                    />

                    {" "}

                    {error}

                    {" "}

                    <button
                        type="button"
                        onClick={fetchReports}
                    >

                        Try Again

                    </button>

                </div>

            )}


            {/* =============================================
                REPORTS TABLE
                ============================================= */}

            {notificationError && <div role="alert" className="overview-error-message">{notificationError} <button type="button" onClick={closeNotificationReport}>Dismiss</button></div>}
            <div className="report-records-table-container">

            <table className="report-records-table report-records-table--with-source">

                    {/* TABLE HEADER */}

                    <thead>
                        <tr>

                            <th>Reference No.</th>

                            <th>Date</th>

                            <th>Report</th>

                            <th>Type</th>

                            <th>Source</th>

                            <th>Status</th>

                            <th>Action Made to Resolve</th>

                            <th>Details</th>

                        </tr>
                    </thead>


                    {/* =====================================
                        TABLE BODY
                        ===================================== */}

                    <tbody>


                        {/* LOADING STATE */}

                        {loading && (

                            <tr>

                                <td
                                    colSpan={8}
                                    style={{
                                        textAlign: "center",
                                        padding: "40px 20px"
                                    }}
                                >

                                    <FontAwesomeIcon
                                        icon={faSpinner}
                                        spin
                                    />

                                    {" "}

                                    Loading report records...

                                </td>

                            </tr>

                        )}


                        {/* EMPTY STATE */}

                        {!loading &&
                            !error &&
                            paginatedReports.length === 0 && (

                            <tr>

                                <td
                                    colSpan={8}
                                    style={{
                                        textAlign: "center",
                                        padding: "40px 20px"
                                    }}
                                >

                                    <FontAwesomeIcon
                                        icon={faFileLines}
                                        style={{
                                            fontSize: "24px",
                                            color: "#347573",
                                            marginBottom: "10px"
                                        }}
                                    />

                                    <p>

                                        No report records found.

                                    </p>

                                    {(search ||
                                        activeFilterCount > 0) && (

                                        <button
                                            type="button"
                                            className="report-records-filter"
                                            onClick={handleClearFilters}
                                        >

                                            Clear Filters

                                        </button>

                                    )}

                                </td>

                            </tr>

                        )}


                        {/* ERROR STATE */}

                        {!loading &&
                            error &&
                            reports.length === 0 && (

                            <tr>

                                <td
                                    colSpan={8}
                                    style={{
                                        textAlign: "center",
                                        padding: "40px 20px"
                                    }}
                                >

                                    Unable to load report records.

                                </td>

                            </tr>

                        )}


                        {/* =================================
                            REPORT RECORDS
                            ================================= */}

                        {!loading &&
                            paginatedReports.map(
                                (report, index) => (

                                <tr key={report.id}>


                                   {/* REPORT REFERENCE NUMBER */}

                                    <td>

                                        {getReportReference(report)}

                                    </td>


                                    {/* REPORT DATE */}

                                    <td>

                                        {formatDate(
                                            report.created_at
                                        )}

                                    </td>


                                    {/* REPORT TITLE */}

                                    <td className="report-record-title">

                                        {report.title ||
                                            "Untitled Report"}

                                    </td>


                                    {/* REPORT TYPE */}

                                    <td>

                                        {getReportTypeLabel(report)}

                                    </td>

                                    {/* REPORT SUBMISSION SOURCE */}

                                    <td>

                                        <span
                                            className="report-source-label"
                                            data-source={report.submission_source}
                                        >

                                            {report.submission_source === "walk_in"

                                                ? "Walk-in"

                                                : report.submission_source === "online"

                                                    ? "Online"

                                                    : "Unknown"}

                                        </span>

                                    </td>        

                                    {/* REPORT STATUS */}

                                    <td>

                                        <span
                                            className={`
                                                report-status
                                                status-${report.status}
                                            `}
                                        >

                                            {statusLabels[
                                                report.status
                                            ] || report.status}

                                        </span>

                                    </td>


                                    {/* ACTION TAKEN */}

                                    <td className="report-record-action">

                                        {getActionTaken(report)}

                                    </td>


                                    {/* VIEW DETAILS */}

                                    <td>

                                        <button
                                            type="button"
                                            className="report-record-view-bttn"
                                            onClick={() =>

                                                handleViewDetails(report)

                                            }
                                        >

                                            <FontAwesomeIcon
                                                icon={faEye}
                                            />

                                            View Details

                                        </button>

                                    </td>

                                </tr>

                            ))

                        }

                    </tbody>

                </table>

            </div>


            {/* =============================================
                PAGINATION
                ============================================= */}

            {!loading &&
                filteredReports.length > 0 && (

                <div className="report-records-pagination">


                    {/* RECORD COUNTER */}

                    <p className="report-records-pagination-info">

                        Showing {startIndex + 1}–{
                            Math.min(
                                endIndex,
                                filteredReports.length
                            )
                        } of {filteredReports.length} records

                    </p>


                    {/* PAGINATION BUTTONS */}

                    <div className="report-records-pagination-buttons">


                        {/* PREVIOUS PAGE */}

                        <button
                            type="button"
                            className="report-records-page-button"
                            onClick={handlePreviousPage}
                            disabled={safeCurrentPage === 1}
                            aria-label="Previous page"
                        >

                            <FontAwesomeIcon
                                icon={faChevronLeft}
                            />

                        </button>


                        {/* PAGE NUMBER */}

                        <span className="report-records-page-number">

                            Page {safeCurrentPage} of {totalPages}

                        </span>


                        {/* NEXT PAGE */}

                        <button
                            type="button"
                            className="report-records-page-button"
                            onClick={handleNextPage}
                            disabled={
                                safeCurrentPage === totalPages
                            }
                            aria-label="Next page"
                        >

                            <FontAwesomeIcon
                                icon={faChevronRight}
                            />

                        </button>

                    </div>

                </div>

            )}


           {/* =============================================
                REPORT DETAILS MODAL
                ============================================= */}

            {selectedReport && (

                <ReportDetailsModal
                    key={selectedReport.id}
                    report={selectedReport}
                    onClose={handleCloseDetails}
                    onViewProfile={handleViewResidentProfile}
                    readOnly={true}
                />

            )}

            {/* =============================================
                RESIDENT PROFILE MODAL
                ============================================= */}

            {selectedResident && (

                <ResidentProfileModal
                    key={
                        typeof selectedResident === "string"
                            ? selectedResident
                            : selectedResident.id
                    }
                    resident={selectedResident}
                    residentId={
                        typeof selectedResident === "string"
                            ? selectedResident
                            : selectedResident.id
                    }
                    onClose={() => {
                        setSelectedResident(null);
                    }}
                    onViewDetails={report => {
                        setSelectedResident(null);
                        handleViewDetails(report);
                    }}
                />

            )}

        </main>

    );

}