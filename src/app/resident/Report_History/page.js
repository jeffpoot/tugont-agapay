"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import RecentReports from "@/components/RecentReportComponents/page";
import RecentReportDetailsModal from "@/components/modals/RecentReportDetailsModal";
import ResidentFilter from "@/components/modals/ResidentFilter/page";
import CancelReportModal from "@/components/modals/Resident/cancelReport/page";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch } from "@fortawesome/free-solid-svg-icons";

export default function ReportHistory() {
    return <Suspense fallback={<main><p>Loading report history...</p></main>}><ReportHistoryContent /></Suspense>;
}

function ReportHistoryContent() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const supabase = useMemo(() => createClient(), []);
    const cancelLock = useRef(false);
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [appliedFilters, setAppliedFilters] = useState({
        sort: "Newest", type: [], status: []
    });
    const [selectedReport, setSelectedReport] = useState(null);
    const [cancelReport, setCancelReport] = useState(null);
    const [cancelLoading, setCancelLoading] = useState(false);

    useEffect(() => {
        let cancelled = false;
        async function fetchReports() {
            setLoading(true);
            setError("");
            try {
                const { data: { user }, error: userError } = await supabase.auth.getUser();
                if (userError || !user) throw new Error("Unable to retrieve your account.");
                const { data, error: fetchError } = await supabase
                    .from("reports")
                    .select("*")
                    .eq("resident_id", user.id)
                    .is("archived_at", null)
                    .order("created_at", { ascending: false });
                if (fetchError) throw fetchError;
                if (!cancelled) setReports(data || []);
            } catch (err) {
                console.error("Report History Error:", err);
                if (!cancelled) setError("Unable to load your report history.");
            } finally {
                if (!cancelled) setLoading(false);
            }
        }
        fetchReports();
        return () => { cancelled = true; };
    }, [supabase]);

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
                query = query.eq("resident_id", user.id);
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

    const filteredReports = reports.filter(report => {
        const searchValue = search.toLowerCase().trim();
        const matchesSearch = [report.report_number, report.title, report.category,
            report.location, report.status, report.description]
            .filter(Boolean).some(value => String(value).toLowerCase().includes(searchValue));
        const selectedType = appliedFilters.type[0];
        const selectedStatus = appliedFilters.status[0];
        const typeMap = { Complaint: "community_complaint", Disaster: "disaster_report" };
        const matchesType = !selectedType || report.report_type === typeMap[selectedType];
        const matchesStatus = !selectedStatus || report.status?.toLowerCase() ===
            selectedStatus.toLowerCase().replace(/\s+/g, "_");
        return matchesSearch && matchesType && matchesStatus;
    }).sort((a, b) => {
        switch (appliedFilters.sort) {
            case "Oldest": return new Date(a.created_at) - new Date(b.created_at);
            case "A-Z": return (a.title || "").localeCompare(b.title || "");
            default: return new Date(b.created_at) - new Date(a.created_at);
        }
    });

    // Only an explicitly confirmed cancellation may archive a report.
    async function handleCancelReport() {
        if (!cancelReport || cancelLock.current) return;
        cancelLock.current = true;
        setCancelLoading(true);
        try {
            const { data: { user }, error: authError } = await supabase.auth.getUser();
            if (authError) throw authError;
            if (!user) throw new Error("Please log in again.");
            const { data, error } = await supabase.from("reports")
                .update({ archived_at: new Date().toISOString() })
                .eq("id", cancelReport.id)
                .eq("resident_id", user.id)
                .eq("status", "pending")
                .is("archived_at", null)
                .select("id");
            if (error) throw error;
            if (!data?.length) throw new Error("This report can no longer be cancelled. Please refresh your reports.");
            setReports(previous => previous.filter(report => report.id !== cancelReport.id));
            setSelectedReport(previous => previous?.id === cancelReport.id ? null : previous);
            setCancelReport(null);
        } catch (err) {
            console.error("Report cancellation error:", err);
            alert(err.message || "Unable to cancel report.");
        } finally {
            cancelLock.current = false;
            setCancelLoading(false);
        }
    }

    return (
        <main>
            <div className="report-history-header">
                <h1>Report History</h1>
                <p>View and manage the reports you have submitted.</p>
            </div>
            <div className="report-history-search">
                <input type="text" placeholder="Search your reports..."
                    value={search} onChange={e => setSearch(e.target.value)} />
                <FontAwesomeIcon icon={faSearch} />
                <ResidentFilter onApplyFilters={setAppliedFilters} />
            </div>
            {notificationError && <p role="alert" className="error-message">{notificationError} <button type="button" onClick={closeNotificationReport}>Dismiss</button></p>}
            <div className="report-history-container">
                <div className="report-history-list">
                    {loading ? <p>Loading reports...</p> : error ? (
                        <p className="error-message">{error}</p>
                    ) : filteredReports.length > 0 ? filteredReports.map(report => (
                        <RecentReports key={report.id} report={report}
                            onViewDetails={setSelectedReport} onCancel={setCancelReport} />
                    )) : (
                        <p className="report-history-message">
                            {search || appliedFilters.type.length || appliedFilters.status.length || appliedFilters.sort !== "Newest"
                                ? "No reports match your search or filters."
                                : "You don't have any report history yet."}
                        </p>
                    )}
                </div>
            </div>
            {selectedReport && (
                <RecentReportDetailsModal key={selectedReport.id} report={selectedReport}
                    onClose={closeNotificationReport}
                    onSaved={updatedReport => setReports(previous => previous.map(report =>
                        report.id === updatedReport.id ? updatedReport : report))} />
            )}
            <CancelReportModal isOpen={Boolean(cancelReport)} loading={cancelLoading}
                onKeep={() => { if (!cancelLock.current) setCancelReport(null); }}
                onConfirm={handleCancelReport} />
        </main>
    );
}
