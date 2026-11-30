
"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch, faLock } from "@fortawesome/free-solid-svg-icons";
import Link from "next/link";
import RecentReports from "@/components/RecentReportComponents/page";
import RecentReportDetailsModal from "@/components/modals/RecentReportDetailsModal";
import ResidentFilter from "@/components/modals/ResidentFilter/page";
import CancelReportModal from "@/components/modals/Resident/cancelReport/page";

import Image from "next/image";
async function readVerificationStatus(supabase, userId) {
    const { data, error } = await supabase
        .from("resident_verifications")
        .select("status")
        .eq("resident_id", userId)
        .maybeSingle();
    if (error) throw error;
    return data?.status || "missing";
}

function VerificationNotice({ status }) {
    const messages = {
        loading: [
            "Checking Barangay ID",
            "Your verification status is being retrieved."
        ],

        missing: [
            "Barangay ID Required",
            "Submit your Barangay ID through User Settings to complete your account verification."
        ],

        pending: [
            "Barangay ID Verification Pending",
            "Your Barangay ID is currently awaiting review. Report submission will become available once your account has been verified."
        ],

        rejected: [
            "Barangay ID Rejected",
            "Your submitted Barangay ID could not be verified. Visit User Settings to review the rejection reason and submit a replacement."
        ],

        error: [
            "Unable to Check Verification",
            "Visit User Settings to check your verification status."
        ]
    };

    const [heading, message] =
        messages[status] || messages.error;

    return (
        <section
            className="resident-verification-notice"
            role="status"
            data-status={status}
        >
            <FontAwesomeIcon
                icon={faLock}
                aria-hidden="true"
            />

            <div>
                <h2>{heading}</h2>
                <p>{message}</p>
            </div>

            {status !== "loading" && (
                <Link
                    href="/resident/User_Settings#barangay-id-verification"
                    className="resident-verification-settings-link"
                >
                    {status === "rejected"
                        ? "Review and Resubmit"
                        : status === "missing"
                            ? "Upload Barangay ID"
                            : "Check Status"}
                </Link>
            )}
        </section>
    );
}


export default function ResidentPage() {
    const supabase = useMemo(() => createClient(), []);

    const [reports, setReports] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedReport, setSelectedReport] = useState(null);
    const [cancelReport, setCancelReport] = useState(null);
    const [cancelLoading, setCancelLoading] = useState(false);

    
    const [verificationStatus, setVerificationStatus] = useState("loading");
    const [verificationRetry, setVerificationRetry] = useState(0);

    useEffect(() => {
        let cancelled = false;
        let requestId = 0;
        async function checkVerification() {
            const id = ++requestId;
            try {
                const { data: { user }, error } = await supabase.auth.getUser();
                if (error || !user) throw error || new Error("Please log in.");
                const status = await readVerificationStatus(supabase, user.id);
                if (!cancelled && id === requestId) setVerificationStatus(status);
            } catch (error) {
                console.error("Verification status check failed:", error);
                if (!cancelled && id === requestId) setVerificationStatus("error");
            }
        }
        checkVerification();
        window.addEventListener("focus", checkVerification);
        const timer = window.setInterval(() => {
            if (document.visibilityState === "visible") checkVerification();
        }, 30000);
        return () => {
            cancelled = true;
            window.removeEventListener("focus", checkVerification);
            window.clearInterval(timer);
        };
    }, [supabase, verificationRetry]);

    const canCreateReports = verificationStatus === "verified";

    // Fetch resident reports
    useEffect(() => {
        async function fetchReports() {
            try {
                const {
                    data: { user },
                    error: authError
                } = await supabase.auth.getUser();

                if (authError) throw authError;
                if (!user) throw new Error("Please log in.");

                const { data, error: fetchError } = await supabase
                    .from("reports")
                    .select("*")
                    .eq("resident_id", user.id)
                    .is("archived_at", null)
                    .order("created_at", { ascending: false });

                    console.log("Current User ID:", user.id);
                    console.log("Reports from Supabase:", data);
                    console.log("Supabase Error:", fetchError);

                if (fetchError) throw fetchError;

                setReports(data || []);

            } catch (err) {
                console.error("Report fetching error:", err);
                setError(err.message || "Unable to load reports.");
            } finally {
                setLoading(false);
            }
        }
        fetchReports();
    }, []);

    const [appliedFilters, setAppliedFilters] = useState({
    sort: "Newest",
    type: [],
    status: [],
    });

    // Handle navigation to blur active elements
    function handleNavigation() {
    document.activeElement?.blur();
    }
        // Handle report cancellation
    async function handleCancelReport() {
        if (!cancelReport || cancelLoading) return;

        try {
            setCancelLoading(true);

            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError) throw authError;
            if (!user) throw new Error("Please log in again.");

            const { data, error } = await supabase
                .from("reports")
                .update({
                    archived_at: new Date().toISOString()
                })
                .eq("id", cancelReport.id)
                .eq("resident_id", user.id)
                .eq("status", "pending")
                .is("archived_at", null)
                .select("id");

            if (error) throw error;

            if (!data || data.length === 0) {
                throw new Error(
                    "This report can no longer be cancelled. Please refresh your reports."
                );
            }

            setReports(previous =>
                previous.filter(report => report.id !== cancelReport.id)
            );

            setCancelReport(null);

        } catch (err) {
            console.error("Report archiving error:", err);
            alert(err.message || "Unable to cancel report.");
        } finally {
            setCancelLoading(false);
        }
    }



    
    const filteredReports = reports
    .filter((report) => {
        const term = search.toLowerCase();

        const matchesSearch =
            report.title?.toLowerCase().includes(term) ||
            report.category?.toLowerCase().includes(term) ||
            report.location?.toLowerCase().includes(term) ||
            String(report.report_number).includes(term);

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


    return (
    <main>

        {!canCreateReports && (
            <VerificationNotice status={verificationStatus} />
        )}
        <div className="Create_bttn_container">
            {[
                { href: "/resident/Complaint", className: "community_complaint_create_bttn", image: "/images/CC%20image.jpg", label: "File Community Complaint" },
                { href: "/resident/Disaster", className: "disaster_report_create_bttn", image: "/images/DR%20image.jpg", label: "File Disaster Report" }
            ].map(item => {
                const card = <div className={item.className}>
                    <Image src={item.image} alt="" width={300} height={200} />
                    <span className="resident-create-card-label">{!canCreateReports && <FontAwesomeIcon icon={faLock} />} {item.label}</span>
                </div>;
                return canCreateReports ? (
                    <Link key={item.href} href={item.href}>{card}</Link>
                ) : (
                    <div key={item.href} className="resident-create-disabled" aria-disabled="true">{card}</div>
                );
            })}
        </div>

            {/* Recent Complaints / Reports Header */}
            <div className="Recent_complaint_report_header">

                <h1>Recent Complaints/Reports</h1>

                <div className="Search-container">
                    <input
                        type="text"
                        id="recent-search-bar"
                        placeholder="Search reports..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    <FontAwesomeIcon icon={faSearch} />
                </div>

               <ResidentFilter onApplyFilters={setAppliedFilters} />

            </div>
            
            {/* Recent Reports Container */}
            <div className="recent-reports-container">

                <div className="recent-reports-list">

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
                        <p className="recent-reports-message">
                            {search
                                ? "No matching reports found."
                                : "You haven't submitted any reports yet."}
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


        <CancelReportModal
            isOpen={!!cancelReport}
            loading={cancelLoading}
            onKeep={() => setCancelReport(null)}
            onConfirm={handleCancelReport}
        />
        </main>
    );
}
