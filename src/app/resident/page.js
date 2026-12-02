"use client";

import {
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";

import { createClient } from "@/lib/supabase/client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faSearch,
    faLock
} from "@fortawesome/free-solid-svg-icons";

import Link from "next/link";
import Image from "next/image";

import RecentReports from "@/components/RecentReportComponents/page";
import RecentReportDetailsModal from "@/components/modals/RecentReportDetailsModal";
import ResidentFilter from "@/components/modals/ResidentFilter/page";
import CancelReportModal from "@/components/modals/Resident/cancelReport/page";

/* =========================================================
   BARANGAY ID VERIFICATION
   ========================================================= */

async function readVerificationStatus(supabase, userId) {
    const { data, error } = await supabase
        .from("resident_verifications")
        .select("status")
        .eq("resident_id", userId)
        .maybeSingle();

    if (error) throw error;

    return data?.status || "missing";
}

/* =========================================================
   VERIFICATION NOTICE
   ========================================================= */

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

/* =========================================================
   REPORT SEARCH AND FILTERING
   ========================================================= */

function filterReports(reports, search, filters) {
    const term = search.trim().toLowerCase();

    const typeMap = {
        Complaint: "community_complaint",
        Disaster: "disaster_report"
    };

    const selectedType = filters.type[0];

    const selectedStatus = filters.status[0]
        ?.toLowerCase()
        .replace(/\s+/g, "_");

    return reports
        .filter(report => {
            const matchesSearch =
                !term ||
                [
                    report.title,
                    report.category,
                    report.location,
                    report.report_number,
                    report.description,
                    report.status?.replace(/_/g, " ")
                ].some(value =>
                    String(value ?? "")
                        .toLowerCase()
                        .includes(term)
                );

            const matchesType =
                !selectedType ||
                report.report_type === typeMap[selectedType];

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
   RESIDENT HOME PAGE
   ========================================================= */

export default function ResidentPage() {
    const supabase = useMemo(
        () => createClient(),
        []
    );

    /* =====================================================
       REPORT STATES
       ===================================================== */

    const [reports, setReports] = useState([]);
    const [search, setSearch] = useState("");

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [selectedReport, setSelectedReport] =
        useState(null);

    const [cancelReport, setCancelReport] =
        useState(null);

    const [cancelLoading, setCancelLoading] =
        useState(false);

    const [reportRetry, setReportRetry] =
        useState(0);

    /* =====================================================
       VERIFICATION STATE
       ===================================================== */

    const [verificationStatus, setVerificationStatus] =
        useState("loading");

    const canCreateReports =
        verificationStatus === "verified";

    /* =====================================================
       FILTER STATES
       ===================================================== */

    const [appliedFilters, setAppliedFilters] =
        useState({
            sort: "Newest",
            type: [],
            status: []
        });

    /* =====================================================
       OPERATION LOCK
       ===================================================== */

    const cancelLock = useRef(false);

    /* =====================================================
       CHECK BARANGAY ID VERIFICATION
       ===================================================== */

    useEffect(() => {
        let cancelled = false;
        let requestId = 0;

        async function checkVerification() {
            const id = ++requestId;

            try {
                const {
                    data: { user },
                    error
                } = await supabase.auth.getUser();

                if (error || !user) {
                    throw error ||
                        new Error("Please log in.");
                }

                const status =
                    await readVerificationStatus(
                        supabase,
                        user.id
                    );

                if (
                    !cancelled &&
                    id === requestId
                ) {
                    setVerificationStatus(status);
                }

            } catch {
                if (
                    !cancelled &&
                    id === requestId
                ) {
                    setVerificationStatus("error");
                }
            }
        }

        checkVerification();

        window.addEventListener(
            "focus",
            checkVerification
        );

        const timer = window.setInterval(() => {
            if (
                document.visibilityState === "visible"
            ) {
                checkVerification();
            }
        }, 30000);

        return () => {
            cancelled = true;

            window.removeEventListener(
                "focus",
                checkVerification
            );

            window.clearInterval(timer);
        };

    }, [supabase]);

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

                if (authError) {
                    throw authError;
                }

                if (!user) {
                    throw new Error("Please log in.");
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

                if (fetchError) {
                    throw fetchError;
                }

                if (active) {
                    setReports(data || []);
                }

            } catch {
                if (active) {
                    setError(
                        "Unable to load your reports. Please try again."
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
       CANCEL REPORT
       ===================================================== */

    async function handleCancelReport() {
        if (
            !cancelReport ||
            cancelLock.current
        ) {
            return;
        }

        cancelLock.current = true;

        setCancelLoading(true);

        try {
            const {
                data: { user },
                error: authError
            } = await supabase.auth.getUser();

            if (authError) {
                throw authError;
            }

            if (!user) {
                throw new Error(
                    "Please log in again."
                );
            }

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

            if (error) {
                throw error;
            }

            if (!data || data.length === 0) {
                throw new Error(
                    "This report can no longer be cancelled. Please refresh your reports."
                );
            }

            setReports(previous =>
                previous.filter(
                    report =>
                        report.id !== cancelReport.id
                )
            );

            setSelectedReport(previous =>
                previous?.id === cancelReport.id
                    ? null
                    : previous
            );

            setCancelReport(null);

        } catch {
            alert(
                "Unable to cancel this report. It may have already been processed. Please refresh and try again."
            );

        } finally {
            cancelLock.current = false;

            setCancelLoading(false);
        }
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
    }

    /* =====================================================
       FILTERED REPORTS
       ===================================================== */

    const filteredReports = useMemo(
        () =>
            filterReports(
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
       REPORT CREATION CARDS
       ===================================================== */

    const creationCards = [
        {
            href: "/resident/Complaint",
            className: "community_complaint_create_bttn",
            image: "/images/CC%20image.jpg",
            label: "File Community Complaint"
        },
        {
            href: "/resident/Disaster",
            className: "disaster_report_create_bttn",
            image: "/images/DR%20image.jpg",
            label: "File Disaster Report"
        }
    ];

    /* =====================================================
       PAGE INTERFACE
       ===================================================== */

    return (
        <main>

            {/* =============================================
               BARANGAY ID VERIFICATION NOTICE
               ============================================= */}

            {!canCreateReports && (
                <VerificationNotice
                    status={verificationStatus}
                />
            )}

            {/* =============================================
               REPORT CREATION BUTTONS
               ============================================= */}

            <div className="Create_bttn_container">

                {creationCards.map(item => {
                    const card = (
                        <div className={item.className}>

                            <Image
                                src={item.image}
                                alt=""
                                width={300}
                                height={200}
                            />

                            <span className="resident-create-card-label">

                                {!canCreateReports && (
                                    <FontAwesomeIcon
                                        icon={faLock}
                                        aria-hidden="true"
                                    />
                                )}

                                {" "}

                                {item.label}

                            </span>

                        </div>
                    );

                    return canCreateReports ? (

                        <Link
                            key={item.href}
                            href={item.href}
                        >
                            {card}
                        </Link>

                    ) : (

                        <div
                            key={item.href}
                            className="resident-create-disabled"
                            aria-disabled="true"
                        >
                            {card}
                        </div>

                    );
                })}

            </div>

            {/* =============================================
               RECENT COMPLAINTS / REPORTS HEADER
               ============================================= */}

            <div className="Recent_complaint_report_header">

                <h1>Recent Complaints/Reports</h1>

                {/* Search Reports */}

                <div className="Search-container">

                    <input
                        type="text"
                        id="recent-search-bar"
                        placeholder="Search reports..."
                        aria-label="Search your reports"
                        value={search}
                        onChange={event =>
                            setSearch(event.target.value)
                        }
                    />

                    <FontAwesomeIcon
                        icon={faSearch}
                        aria-hidden="true"
                    />

                </div>

                {/* Report Filters */}

                <ResidentFilter
                    onApplyFilters={setAppliedFilters}
                />

            </div>

            {/* =============================================
               RECENT REPORTS CONTAINER
               ============================================= */}

            <div className="recent-reports-container">

                <div className="recent-reports-list">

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
                                onViewDetails={setSelectedReport}
                                onCancel={setCancelReport}
                            />

                        ))

                    ) : (

                        <p className="recent-reports-message">

                            {hasFilters
                                ? "No matching reports found."
                                : "You haven't submitted any reports yet."}

                        </p>

                    )}

                </div>

            </div>

            {/* =============================================
               RECENT REPORT DETAILS MODAL
               ============================================= */}

            {selectedReport && (

                <RecentReportDetailsModal
                    key={selectedReport.id}
                    report={selectedReport}
                    onClose={() =>
                        setSelectedReport(null)
                    }
                    onSaved={handleReportSaved}
                />

            )}

            {/* =============================================
               CANCEL REPORT CONFIRMATION MODAL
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