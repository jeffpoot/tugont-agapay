
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import RecentReports from "@/components/RecentReportComponents/page";
import RecentReportDetailsModal from "@/components/modals/RecentReportDetailsModal";
import ResidentFilter from "@/components/modals/ResidentFilter/page";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch } from "@fortawesome/free-solid-svg-icons";

export default function ReportHistory() {
    const supabase = createClient();

    const [reports, setReports] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    const [appliedFilters, setAppliedFilters] = useState({
        sort: "Newest",
        type: [],
        status: [],
    });

    const [selectedReport, setSelectedReport] = useState(null);
    const [cancelReport, setCancelReport] = useState(null);
    const [cancelLoading, setCancelLoading] = useState(false);

    // Fetch Resident Reports
    useEffect(() => {
        const fetchReports = async () => {
            setLoading(true);
            setError("");

            try {
                const {
                    data: { user },
                    error: userError
                } = await supabase.auth.getUser();

                if (userError || !user) {
                    throw new Error("Unable to retrieve your account.");
                }

                const { data, error: fetchError } = await supabase
                    .from("reports")
                    .select("*")
                    .eq("resident_id", user.id)
                    .is("archived_at", null)
                    .order("created_at", { ascending: false });

                if (fetchError) {
                    throw fetchError;
                }

                setReports(data || []);

            } catch (err) {
                console.error("Report History Error:", err);
                setError("Unable to load your report history.");
            } finally {
                setLoading(false);
            }
        };

        fetchReports();
    }, []);

    // Search, Filter, and Sort Reports
    const filteredReports = reports
        .filter((report) => {
            const searchValue = search.toLowerCase().trim();

            const matchesSearch =
                [
                    report.report_number,
                    report.title,
                    report.category,
                    report.location,
                    report.status,
                    report.description
                ]
                    .filter(Boolean)
                    .some((value) =>
                        String(value).toLowerCase().includes(searchValue)
                    );

            const selectedType = appliedFilters.type[0];
            const selectedStatus = appliedFilters.status[0];

            const typeMap = {
                Complaint: "community_complaint",
                Disaster: "disaster_report",
            };

            const matchesType =
                !selectedType ||
                report.report_type === typeMap[selectedType];

            const matchesStatus =
                !selectedStatus ||
                report.status?.toLowerCase() ===
                    selectedStatus.toLowerCase().replace(" ", "_");

            return matchesSearch && matchesType && matchesStatus;
        })
        .sort((a, b) => {
            switch (appliedFilters.sort) {
                case "Oldest":
                    return new Date(a.created_at) - new Date(b.created_at);

                case "A-Z":
                    return (a.title || "").localeCompare(b.title || "");

                case "Newest":
                default:
                    return new Date(b.created_at) - new Date(a.created_at);
            }
        });

    // Handle report cancellation
    async function handleCancelReport() {
        if (!cancelReport) return;

        try {
            setCancelLoading(true);

            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError) throw authError;
            if (!user) throw new Error("Please log in again.");

            const { error } = await supabase
                .from("reports")
                .update({
                    archived_at: new Date().toISOString()
                })
                .eq("id", cancelReport.id)
                .eq("resident_id", user.id)
                .eq("status", "pending");

            if (error) throw error;

            // Remove the report from Report History
            setReports((previous) =>
                previous.filter((report) => report.id !== cancelReport.id)
            );

            setCancelReport(null);

        } catch (err) {
            console.error("Report archiving error:", err);
            alert(err.message || "Unable to remove report.");

        } finally {
            setCancelLoading(false);
        }
    }

    return (
        <main>

            {/* Report History Header */}
            <div className="report-history-header">
                <h1>Report History</h1>
                <p>View and manage the reports you have submitted.</p>
            </div>

            {/* Report History Search and Filter */}
            <div className="report-history-search">

                <input
                    type="text"
                    placeholder="Search your reports..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />

                <FontAwesomeIcon icon={faSearch} />

                <ResidentFilter
                    onApplyFilters={setAppliedFilters}
                />

            </div>

            {/* Report History Container */}
            <div className="report-history-container">

                <div className="report-history-list">

                    {loading ? (
                        <p>Loading reports...</p>
                    ) : error ? (
                        <p className="error-message">{error}</p>
                    ) : filteredReports.length > 0 ? (

                        filteredReports.map((report) => (
                            <RecentReports
                                key={report.id}
                                report={report}
                                onViewDetails={setSelectedReport}
                                onCancel={setCancelReport}
                            />
                        ))

                    ) : (
                        <p className="report-history-message">
                            {search ||
                            appliedFilters.type.length > 0 ||
                            appliedFilters.status.length > 0 ||
                            appliedFilters.sort !== "Newest"
                                ? "No reports match your search or filters."
                                : "You don't have any report history yet."}
                        </p>
                    )}

                </div>

            </div>

            {/* Edit Report Modal */}
            {selectedReport && (
                <RecentReportDetailsModal
                    report={selectedReport}
                    onClose={() => setSelectedReport(null)}
                    onSaved={(updatedReport) => {
                        setReports((previous) =>
                            previous.map((report) =>
                                report.id === updatedReport.id
                                    ? updatedReport
                                    : report
                            )
                        );
                    }}
                />
            )}

            {/* Cancel Report Modal */}
            {cancelReport && (
                <div className="report-confirm-overlay">
                    <div className="report-confirm-modal">

                        <h3>Remove Report?</h3>

                        <p>
                            Are you sure you want to remove this report from your
                            report history? This will only hide it from your account.
                        </p>

                        <div>
                            <button
                                type="button"
                                onClick={() => setCancelReport(null)}
                                disabled={cancelLoading}
                            >
                                Keep Report
                            </button>

                            <button
                                type="button"
                                onClick={handleCancelReport}
                                disabled={cancelLoading}
                            >
                                {cancelLoading ? "Removing..." : "Remove Report"}
                            </button>
                        </div>

                    </div>
                </div>
            )}

        </main>
    );
}
