
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import RecentReports from "@/components/RecentReportComponents/page";
import RecentReportDetailsModal from "@/components/modals/RecentReportDetailsModal";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch } from "@fortawesome/free-solid-svg-icons";
export default function ReportHistory() {
    const supabase = createClient();

    const [reports, setReports] = useState([]);
    const [filteredReports, setFilteredReports] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    const [selectedReport, setSelectedReport] = useState(null);
    const [cancelReport, setCancelReport] = useState(null);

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
                    .order("created_at", { ascending: false });

                if (fetchError) {
                    throw fetchError;
                }

                setReports(data || []);
                setFilteredReports(data || []);

            } catch (err) {
                console.error("Report History Error:", err);
                setError("Unable to load your report history.");
            } finally {
                setLoading(false);
            }
        };

        fetchReports();
    }, []);

    // Search and Filter Reports
    useEffect(() => {
        const searchValue = search.toLowerCase().trim();

        if (!searchValue) {
            setFilteredReports(reports);
            return;
        }

        const filtered = reports.filter((report) =>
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
                )
        );

        setFilteredReports(filtered);
    }, [search, reports]);

    return (
        <main>
            {/* Report History Header */}
            <div className="report-history-header">
                <h1>Report History</h1>
                <p>View and manage the reports you have submitted.</p>
            </div>

            {/* Report History Search */}
            <div className="report-history-search">
                <input
                    type="text"
                    placeholder="Search your reports..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                 <FontAwesomeIcon icon={faSearch} />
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
                            {search
                                ? "No matching reports found."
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
        </main>
    );
}
