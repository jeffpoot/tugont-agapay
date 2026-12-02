"use client";

import {
    Suspense,
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";

import {
    usePathname,
    useSearchParams,
    useRouter
} from "next/navigation";

import { createClient } from "@/lib/supabase/client";

import RecentReports from "@/components/RecentReportComponents/page";
import RecentReportDetailsModal from "@/components/modals/RecentReportDetailsModal";
import ResidentFilter from "@/components/modals/ResidentFilter/page";
import CancelReportModal from "@/components/modals/Resident/cancelReport/page";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch } from "@fortawesome/free-solid-svg-icons";

/* =========================================================
   FILTER CONFIGURATION
   ========================================================= */

const reportTypeMap = {
    Complaint: "community_complaint",
    Disaster: "disaster_report"
};

/* =========================================================
   REPORT SEARCH, FILTERING AND SORTING
   ========================================================= */

function filterReports(reports, search, filters) {

    const term = search.trim().toLowerCase();

    const selectedType = filters.type[0];

    const selectedStatus = filters.status[0]
        ?.toLowerCase()
        .replace(/\s+/g, "_");

    return reports
        .filter(report => {

            const matchesSearch =
                !term ||
                [
                    report.report_number,
                    report.title,
                    report.category,
                    report.location,
                    report.description,
                    report.status,
                    report.status?.replace(/_/g, " ")
                ].some(value =>
                    String(value ?? "")
                        .toLowerCase()
                        .includes(term)
                );

            const matchesType =
                !selectedType ||
                report.report_type === reportTypeMap[selectedType];

            const matchesStatus =
                !selectedStatus ||
                report.status?.toLowerCase() === selectedStatus;

            return (
                matchesSearch &&
                matchesType &&
                matchesStatus
            );
        })
        .sort((a, b) => {

            if (filters.sort === "A-Z") {

                return (a.title || "").localeCompare(
                    b.title || ""
                );

            }

            const difference =
                new Date(a.created_at) -
                new Date(b.created_at);

            return filters.sort === "Oldest"
                ? difference
                : -difference;
        });
}

/* =========================================================
   REPORT HISTORY PAGE
   ========================================================= */

export default function ReportHistory() {

    return (
        <Suspense
            fallback={
                <main>
                    <p role="status">
                        Loading report history...
                    </p>
                </main>
            }
        >
            <ReportHistoryContent />
        </Suspense>
    );
}

/* =========================================================
   REPORT HISTORY CONTENT
   ========================================================= */

function ReportHistoryContent() {

    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const supabase = useMemo(
        () => createClient(),
        []
    );

    /* =====================================================
       REFERENCES
       ===================================================== */

    const cancelLock = useRef(false);

    const notificationRequestRef = useRef(0);

    /* =====================================================
       REPORT STATES
       ===================================================== */

    const [reports, setReports] = useState([]);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [reportRetry, setReportRetry] = useState(0);

    /* =====================================================
       SEARCH AND FILTER STATES
       ===================================================== */

    const [search, setSearch] = useState("");

    const [appliedFilters, setAppliedFilters] = useState({
        sort: "Newest",
        type: [],
        status: []
    });

    /* =====================================================
       MODAL STATES
       ===================================================== */

    const [selectedReport, setSelectedReport] =
        useState(null);

    const [cancelReport, setCancelReport] =
        useState(null);

    const [cancelLoading, setCancelLoading] =
        useState(false);

    /* =====================================================
       NOTIFICATION STATES
       ===================================================== */

    const requestedReportId =
        searchParams.get("reportId");

    const notificationId =
        searchParams.get("notificationId");

    const [notificationError, setNotificationError] =
        useState("");

    /* =====================================================
       FETCH RESIDENT REPORTS
       ===================================================== */

    useEffect(() => {

        let active = true;

        async function fetchReports() {

            setLoading(true);
            setError("");

            try {

                const {
                    data: { user },
                    error: authError
                } = await supabase.auth.getUser();

                if (authError || !user) {

                    throw new Error(
                        "Unable to retrieve your account."
                    );

                }

                const {
                    data,
                    error: fetchError
                } = await supabase
                    .from("reports")
                    .select("*")
                    .eq("resident_id", user.id)
                    .is("archived_at", null)
                    .order("created_at", {
                        ascending: false
                    });

                if (fetchError) throw fetchError;

                if (active) {
                    setReports(data || []);
                }

            } catch {

                if (active) {

                    setError(
                        "Unable to load your report history. Please try again."
                    );

                }

            } finally {

                if (active) {
                    setLoading(false);
                }

            }

        }

        fetchReports();

        return () => {
            active = false;
        };

    }, [supabase, reportRetry]);

    /* =====================================================
       OPEN REPORT FROM NOTIFICATION
       ===================================================== */

    useEffect(() => {

        if (!requestedReportId) return;

        let active = true;

        const requestId =
            ++notificationRequestRef.current;

        function isCurrentRequest() {

            return (
                active &&
                requestId === notificationRequestRef.current
            );

        }

        async function openNotificationReport() {

            setNotificationError("");
            setSelectedReport(null);

            try {

                const {
                    data: { user },
                    error: authError
                } = await supabase.auth.getUser();

                if (authError || !user) {

                    throw new Error(
                        "Please log in again."
                    );

                }

                const {
                    data,
                    error: reportError
                } = await supabase
                    .from("reports")
                    .select("*")
                    .eq("id", requestedReportId)
                    .eq("resident_id", user.id)
                    .is("archived_at", null)
                    .maybeSingle();

                if (reportError || !data) {

                    throw new Error(
                        "This report is unavailable or you do not have access to it."
                    );

                }

                if (isCurrentRequest()) {

                    setSelectedReport(data);

                }

            } catch {

                if (isCurrentRequest()) {

                    setNotificationError(
                        "Unable to open the linked report. It may no longer be available."
                    );

                }

            }

        }

        openNotificationReport();

        return () => {
            active = false;
        };

    }, [
        requestedReportId,
        notificationId,
        supabase
    ]);

    /* =====================================================
       CLEAR NOTIFICATION URL PARAMETERS
       ===================================================== */

    function clearNotificationParameters() {

        if (
            !searchParams.has("reportId") &&
            !searchParams.has("notificationId")
        ) {
            return;
        }

        const params = new URLSearchParams(
            searchParams.toString()
        );

        params.delete("reportId");
        params.delete("notificationId");

        const query = params.toString();

        const destination = query
            ? `${pathname}?${query}`
            : pathname;

        router.replace(destination, {
            scroll: false
        });

    }

    /* =====================================================
       OPEN REPORT MANUALLY
       ===================================================== */

    function handleViewReport(report) {

        // Invalidate outstanding notification requests.
        notificationRequestRef.current += 1;

        setNotificationError("");

        clearNotificationParameters();

        setSelectedReport(report);

    }

    /* =====================================================
       CLOSE REPORT DETAILS
       ===================================================== */

    function handleCloseReport() {

        notificationRequestRef.current += 1;

        setSelectedReport(null);
        setNotificationError("");

        clearNotificationParameters();

    }

    /* =====================================================
       UPDATE SAVED REPORT
       ===================================================== */

    function handleReportSaved(updatedReport) {

        if (!updatedReport?.id) return;

        setReports(previous =>
            previous.map(report =>
                report.id === updatedReport.id
                    ? {
                        ...report,
                        ...updatedReport
                    }
                    : report
            )
        );

        setSelectedReport(previous =>
            previous?.id === updatedReport.id
                ? {
                    ...previous,
                    ...updatedReport
                }
                : previous
        );

    }

    /* =====================================================
       REQUEST REPORT CANCELLATION
       ===================================================== */

    function requestCancelReport(report) {

        if (
            cancelLock.current ||
            !report?.id ||
            report.status !== "pending" ||
            report.archived_at
        ) {
            return;
        }

        setCancelReport(report);

    }

    /* =====================================================
       CONFIRM REPORT CANCELLATION
       ===================================================== */

    async function handleCancelReport() {

        if (
            !cancelReport?.id ||
            cancelLock.current
        ) {
            return;
        }

        cancelLock.current = true;

        const reportId = cancelReport.id;

        setCancelLoading(true);

        try {

            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError || !user) {

                throw new Error(
                    "Please log in again."
                );

            }

            const {
                data,
                error: cancelError
            } = await supabase
                .from("reports")
                .update({
                    archived_at: new Date().toISOString()
                })
                .eq("id", reportId)
                .eq("resident_id", user.id)
                .eq("status", "pending")
                .is("archived_at", null)
                .select("id");

            if (cancelError) {

                throw new Error(
                    "Unable to cancel your report. Please try again."
                );

            }

            if (!data?.length) {

                throw new Error(
                    "This report can no longer be cancelled. Please refresh your report history."
                );

            }

            /* Remove the archived report from the list. */

            setReports(previous =>
                previous.filter(
                    report => report.id !== reportId
                )
            );

            /* Close the corresponding report details. */

            setSelectedReport(previous =>
                previous?.id === reportId
                    ? null
                    : previous
            );

            /* Clear URL parameters if this was a linked report. */

            if (requestedReportId === reportId) {

                notificationRequestRef.current += 1;

                setNotificationError("");

                clearNotificationParameters();

            }

            setCancelReport(null);

        } catch (err) {

            alert(
                err.message ||
                "Unable to cancel your report."
            );

        } finally {

            cancelLock.current = false;

            setCancelLoading(false);

        }

    }

    /* =====================================================
       FILTERED REPORTS
       ===================================================== */

    const filteredReports = useMemo(
        () => filterReports(
            reports,
            search,
            appliedFilters
        ),
        [
            reports,
            search,
            appliedFilters
        ]
    );

    const hasFilters = Boolean(
        search.trim() ||
        appliedFilters.type.length ||
        appliedFilters.status.length
    );

    /* =====================================================
       PAGE INTERFACE
       ===================================================== */

    return (
        <main>

            {/* =============================================
               REPORT HISTORY HEADER
               ============================================= */}

            <div className="report-history-header">

                <h1>Report History</h1>

                <p>
                    View and manage the reports you have submitted.
                </p>

            </div>

            {/* =============================================
               SEARCH AND FILTER
               ============================================= */}

            <div className="report-history-search">

                <input
                    type="text"
                    placeholder="Search your reports..."
                    aria-label="Search your report history"
                    value={search}
                    onChange={event =>
                        setSearch(event.target.value)
                    }
                />

                <FontAwesomeIcon
                    icon={faSearch}
                    aria-hidden="true"
                />

                <ResidentFilter
                    onApplyFilters={setAppliedFilters}
                />

            </div>

            {/* =============================================
               NOTIFICATION ERROR
               ============================================= */}

            {notificationError && (

                <div
                    className="error-message"
                    role="alert"
                >

                    <p>{notificationError}</p>

                    <button
                        type="button"
                        onClick={handleCloseReport}
                    >
                        Dismiss
                    </button>

                </div>

            )}

            {/* =============================================
               REPORT HISTORY LIST
               ============================================= */}

            <div className="report-history-container">

                <div
                    className="report-history-list"
                    aria-busy={loading}
                >

                    {loading ? (

                        <p role="status">
                            Loading reports...
                        </p>

                    ) : error ? (

                        <div
                            className="error-message"
                            role="alert"
                        >

                            <p>{error}</p>

                            <button
                                type="button"
                                onClick={() =>
                                    setReportRetry(
                                        value => value + 1
                                    )
                                }
                            >
                                Retry
                            </button>

                        </div>

                    ) : filteredReports.length > 0 ? (

                        filteredReports.map(report => (

                            <RecentReports
                                key={report.id}
                                report={report}
                                onViewDetails={handleViewReport}
                                onCancel={requestCancelReport}
                            />

                        ))

                    ) : (

                        <p
                            className="report-history-message"
                            role="status"
                        >

                            {hasFilters
                                ? "No reports match your search or filters."
                                : "You don't have any report history yet."}

                        </p>

                    )}

                </div>

            </div>

            {/* =============================================
               REPORT DETAILS MODAL
               ============================================= */}

            {selectedReport && (

                <RecentReportDetailsModal
                    key={selectedReport.id}
                    report={selectedReport}
                    onClose={handleCloseReport}
                    onSaved={handleReportSaved}
                />

            )}

            {/* =============================================
               CANCEL REPORT CONFIRMATION
               ============================================= */}

            <CancelReportModal
                isOpen={Boolean(cancelReport)}
                loading={cancelLoading}
                onKeep={() => {

                    if (!cancelLock.current) {

                        setCancelReport(null);

                    }

                }}
                onConfirm={handleCancelReport}
            />

        </main>
    );
}