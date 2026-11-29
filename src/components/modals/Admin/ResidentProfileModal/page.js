
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import RecordsAdminFilter, { DEFAULT_PROFILE_FILTERS } from "@/components/modals/Records_AdminFilter/page";
import { createClient } from "@/lib/supabase/client";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faArrowLeft,
    faEnvelope,
    faLocationDot,
    faPhone,
    faUsers,
    faTriangleExclamation,
    faEye,
    faSearch,
    faFilter,
    faCalendar,
    faIdCard
} from "@fortawesome/free-solid-svg-icons";

export default function ResidentProfileModal({
    resident,
    onClose,
    onViewDetails
}) {
    const supabase = useMemo(() => createClient(), []);

    const [reports, setReports] = useState([]);
    const [loadingReports, setLoadingReports] = useState(true);
    const [reportError, setReportError] = useState("");

    const [searchTerm, setSearchTerm] = useState("");
    const [showFilter, setShowFilter] = useState(false);
    const [appliedFilters, setAppliedFilters] = useState({ ...DEFAULT_PROFILE_FILTERS });
    const filterButtonRef = useRef(null);
    const typeFilter = appliedFilters.type || "all";
    const activeFilterCount = Number(appliedFilters.sort !== "Newest") +
        Number(Boolean(appliedFilters.type)) + Number(Boolean(appliedFilters.status)) +
        Number(Boolean(appliedFilters.priority));

    const residentId = resident?.id;

    const isOfficial =
        ["admin", "super_admin"].includes(
            resident?.role
        );

    // ID verification is independent of report history.
    const [verification, setVerification] = useState(null);
    const [verificationLoading, setVerificationLoading] = useState(true);
    const [verificationError, setVerificationError] = useState("");
    const [verificationNotice, setVerificationNotice] = useState("");
    const [idUrl, setIdUrl] = useState("");
    const [showFullId, setShowFullId] = useState(false);
    const [idZoom, setIdZoom] = useState(false);
    const idViewerRef = useRef(null);

    useEffect(() => {
        const dialog = idViewerRef.current;
        if (showFullId && idUrl && dialog && !dialog.open) {
            dialog.showModal();
        }
        return () => {
            if (dialog?.open) dialog.close();
        };
    }, [showFullId, idUrl]);

    function closeFullId() {
        setShowFullId(false);
        setIdZoom(false);
    }
    const [imageLoading, setImageLoading] = useState(false);
    const [imageViewed, setImageViewed] = useState(false);
    const [decision, setDecision] = useState(null);
    const [rejectionReason, setRejectionReason] = useState("");
    const [reviewing, setReviewing] = useState(false);
    const [verificationRevision, setVerificationRevision] = useState(0);
    const reviewLock = useRef(false);
    const imageRequest = useRef(0);
    const activeResident = useRef(residentId);
    activeResident.current = residentId;

    useEffect(() => {
        let cancelled = false;
        imageRequest.current += 1;
        setVerification(null);
        closeFullId();
        setIdUrl("");
        setImageViewed(false);
        setImageLoading(false);
        setDecision(null);
        setRejectionReason("");
        setVerificationError("");
        setVerificationNotice("");
        setVerificationLoading(true);
        async function loadVerification() {
            try {
                if (!residentId || isOfficial) return;
                const { data, error } = await supabase
                    .from("resident_verifications")
                    .select("resident_id, barangay_id_path, status, submitted_at, verified_by, verified_at, rejection_reason")
                    .eq("resident_id", residentId)
                    .maybeSingle();
                if (error) throw error;
                if (!cancelled) setVerification(data);
            } catch (err) {
                if (!cancelled) setVerificationError(err.message || "Unable to load verification.");
            } finally {
                if (!cancelled) setVerificationLoading(false);
            }
        }
        loadVerification();
        return () => { cancelled = true; imageRequest.current += 1; };
    }, [supabase, residentId, isOfficial, verificationRevision]);

    async function viewBarangayId() {
        if (!verification?.barangay_id_path || imageLoading || reviewing) return;
        const request = ++imageRequest.current;
        setImageLoading(true);
        setImageViewed(false);
        setIdUrl("");
        setVerificationError("");
        try {
            const { data, error } = await supabase.storage
                .from("Barangay-ID")
                .createSignedUrl(verification.barangay_id_path, 120);
            if (error) throw error;
            if (!data?.signedUrl) throw new Error("Unable to open the ID image.");
            if (request === imageRequest.current) setIdUrl(data.signedUrl);
        } catch (err) {
            if (request === imageRequest.current) setVerificationError(err.message || "Unable to open the ID image.");
        } finally {
            if (request === imageRequest.current) setImageLoading(false);
        }
    }

    async function reviewBarangayId() {
        if (reviewLock.current || !decision || !imageViewed ||
            verification?.status !== "pending" || verification.resident_id !== residentId) return;
        if (decision === "rejected" && !rejectionReason.trim()) {
            setVerificationError("Please enter a rejection reason.");
            return;
        }
        reviewLock.current = true;
        setReviewing(true);
        setVerificationError("");
        setVerificationNotice("");
        const reviewedId = residentId;
        try {
            const { error } = await supabase.rpc("review_barangay_id", {
                p_resident_id: reviewedId,
                p_file_path: verification.barangay_id_path,
                p_decision: decision,
                p_rejection_reason: decision === "rejected" ? rejectionReason.trim() : null
            });
            if (error) throw error;
            if (activeResident.current !== reviewedId) return;
            setVerification(previous => previous?.resident_id === reviewedId ? {
                ...previous, status: decision,
                rejection_reason: decision === "rejected" ? rejectionReason.trim() : null
            } : previous);
            setVerificationNotice(decision === "verified" ? "Barangay ID confirmed successfully." : "Barangay ID rejected successfully.");
            setDecision(null);
            setRejectionReason("");
            setIdUrl("");
            setImageViewed(false);
        } catch (err) {
            if (activeResident.current === reviewedId) setVerificationError(err.message || "Unable to review Barangay ID. Refresh the status before retrying.");
        } finally {
            reviewLock.current = false;
            setReviewing(false);
        }
    }

    const accountType =

        resident?.role === "super_admin"

            ? "Super Admin"

            : resident?.role === "admin"

                ? "Barangay Official"

                : "Registered Resident";

    const fullName = [
        resident?.first_name,
        resident?.last_name
    ]
        .filter(Boolean)
        .join(" ")
        .trim();

    const displayName = fullName || resident?.full_name || "Resident";

    /* ============================================================
    FETCH SUBMITTED REPORTS
    ============================================================ */

    useEffect(() => {

        let cancelled = false;

        async function loadReports() {

            setLoadingReports(true);
            setReportError("");
            setReports([]);

            try {

                if (!residentId) {

                    throw new Error(
                        "User account ID is missing."
                    );

                }

                const PAGE_SIZE = 500;

                let offset = 0;
                let allReports = [];

                while (true) {

                    let query = supabase
                        .from("reports")
                        .select("*")
                        .is("archived_at", null);

                    if (isOfficial) {

                        /* Official-created walk-in reports */

                        query = query

                            .eq("submitted_by", residentId)

                            .eq("submission_source", "walk_in");

                    } else {

                        /* Resident-created online reports */

                        query = query
                            .eq("resident_id", residentId)
                            .eq("submission_source", "online");

                    }

                    const {
                        data,
                        error
                    } = await query

                        .order("created_at", {
                            ascending: false
                        })

                        .order("id", {
                            ascending: true
                        })

                        .range(
                            offset,
                            offset + PAGE_SIZE - 1
                        );

                    if (error) throw error;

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

                if (!cancelled) {

                    setReports(allReports);

                }

            } catch (error) {

                console.error(
                    "User reports loading error:",
                    error
                );

                if (!cancelled) {

                    setReportError(
                        "Unable to load submitted reports."
                    );

                }

            } finally {

                if (!cancelled) {

                    setLoadingReports(false);

                }

            }

        }

        loadReports();

        return () => {

            cancelled = true;

        };

    }, [
        supabase,
        residentId,
        isOfficial
    ]);

    // Report counts
    const communityReports = reports.filter(
        (report) => report.report_type === "community_complaint"
    );

    const disasterReports = reports.filter(
        (report) => report.report_type === "disaster_report"
    );

    // Search and filter
    const filteredReports = useMemo(() => {
        const result = reports.filter((report) => {
            const matchesType =
                typeFilter === "all" ||
                report.report_type === typeFilter;

            const searchableText = [
                report.title,
                report.category,
                report.description,
                report.location,
                report.report_number
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            const matchesSearch = searchableText.includes(
                searchTerm.trim().toLowerCase()
            );

            const normalize = value => String(value ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");
            const matchesStatus = !appliedFilters.status || normalize(report.status) === normalize(appliedFilters.status);
            const matchesPriority = !appliedFilters.priority || normalize(report.priority) === normalize(appliedFilters.priority);
            return matchesType && matchesSearch && matchesStatus && matchesPriority;
        });
        return result.sort((a, b) => {
            const dateA = new Date(a.created_at).getTime() || 0;
            const dateB = new Date(b.created_at).getTime() || 0;
            if (appliedFilters.sort === "A-Z") {
                return String(a.title || "").localeCompare(String(b.title || ""), undefined,
                    { sensitivity: "base", numeric: true }) || dateB - dateA;
            }
            return appliedFilters.sort === "Oldest" ? dateA - dateB : dateB - dateA;
        });
    }, [reports, searchTerm, typeFilter, appliedFilters]);

    const filteredCommunityReports = filteredReports.filter(
        (report) => report.report_type === "community_complaint"
    );

    const filteredDisasterReports = filteredReports.filter(
        (report) => report.report_type === "disaster_report"
    );

    function formatDate(date) {
        if (!date) return "No date";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "No date";
        }

        return parsedDate.toLocaleDateString("en-PH", {
            month: "2-digit",
            day: "2-digit",
            year: "numeric"
        });
    }

    function getStatusLabel(status) {
        const labels = {
            pending: "Pending",
            in_progress: "In Progress",
            resolved: "Resolved",
            rejected: "Rejected"
        };

        return labels[status] || status || "Unknown";
    }

    function getPriorityLabel(priority) {
        const labels = {
            urgent: "Urgent",
            attention_needed: "Attention Needed",
            non_urgent: "Non-Urgent"
        };

        return labels[priority] || priority || "Not specified";
    }

    function getReportTypeLabel(type) {
        if (type === "disaster_report") {
            return "Disaster Reports";
        }

        return "Community Complaints";
    }

    function getReportTypeIcon(type) {
        if (type === "disaster_report") {
            return faTriangleExclamation;
        }

        return faUsers;
    }

    function handleViewDetails(report) {
        onViewDetails?.(report);
    }

    function renderReportCard(report) {
        return (
            <div className="resident-profile-report-card" key={report.id}>

                <div className="resident-profile-report-information">

                    <h4>
                        {report.title || "Untitled Report"}
                    </h4>

                    <div className="resident-profile-report-meta">
                        <span className={`report-status status-${report.status}`}>
                            {getStatusLabel(report.status)}
                        </span>

                        <span className={`report-priority priority-${report.priority}`}>
                            {getPriorityLabel(report.priority)}
                        </span>
                    </div>

                    <p className="resident-profile-report-date">
                        <FontAwesomeIcon icon={faCalendar} />
                        {formatDate(report.created_at)}
                    </p>

                </div>

                <button
                    type="button"
                    className="resident-profile-view-details-button"
                    onClick={() => handleViewDetails(report)}
                >
                    <FontAwesomeIcon icon={faEye} />
                    View Details
                </button>

            </div>
        );
    }

    function renderReportSection(title, type, sectionReports) {
        return (
            <section className="resident-profile-report-section" key={type}>

                <div className="resident-profile-report-section-header">

                    <div className="resident-profile-report-section-title">
                        <FontAwesomeIcon icon={getReportTypeIcon(type)} />
                        <h3>{title}</h3>
                    </div>

                    <span className="resident-profile-report-total">
                        Total: {sectionReports.length}
                    </span>

                </div>

                <div className="resident-profile-report-list">

                    {sectionReports.length > 0 ? (
                        sectionReports.map(renderReportCard)
                    ) : (
                        <p className="resident-profile-empty-reports">
                            No {title.toLowerCase()} found.
                        </p>
                    )}

                </div>

            </section>
        );
    }

    return (
        <div
            className="resident-profile-modal-overlay"
            onClick={(e) => {
                if (e.target === e.currentTarget) {
                    onClose?.();
                }
            }}
        >

            <div className="resident-profile-modal">

                {/* Header */}
                <div className="resident-profile-modal-header">

                    <button
                        type="button"
                        className="resident-profile-back-button"
                        onClick={onClose}
                    >
                        <FontAwesomeIcon icon={faArrowLeft} />
                    </button>

                    <div>
                        <h2>Resident's Profile</h2>
                        <p>
                            View user information and all submitted reports
                        </p>
                    </div>

                </div>

                {/* Main Content */}
                <div className="resident-profile-modal-content">

                    {/* Resident Information */}
                    <aside className="resident-profile-information">

                        <div className="resident-profile-avatar-container">

                            <img
                                src={
                                    resident?.profile_photo_url ||
                                    "/images/default_profile.jpg"
                                }
                                alt={`${displayName}'s profile`}
                                className="resident-profile-avatar"
                                onError={(e) => {
                                    e.currentTarget.src =
                                        "/images/default_profile.jpg";
                                }}
                            />

                          

                        </div>

                        <h3>{displayName}</h3>

                        <div className="resident-profile-contact-list">

                            <div className="resident-profile-contact-item">
                                <FontAwesomeIcon icon={faEnvelope} />
                                <span>
                                    {resident?.email || "No email provided"}
                                </span>
                            </div>

                            <div className="resident-profile-contact-item">
                                <FontAwesomeIcon icon={faLocationDot} />
                                <span>
                                    {resident?.address || "No address provided"}
                                </span>
                            </div>

                            <div className="resident-profile-contact-item">
                                <FontAwesomeIcon icon={faPhone} />
                                <span>
                                    {resident?.phone_number || "No phone number"}
                                </span>
                            </div>

                        </div>

                        {!isOfficial && residentId && (
                            <section className="resident-id-review" aria-label="Barangay ID verification">
                                <h4><FontAwesomeIcon icon={faIdCard} /> Barangay ID Verification</h4>
                                {verificationLoading ? <p>Loading verification...</p> : (
                                    <>
                                        <span className={`resident-id-status resident-id-status-${verificationError && !verification ? "unknown" : verification?.status || "missing"}`}>
                                            {verificationError && !verification ? "Status unavailable" : ({ pending: "Pending Verification", verified: "Verified", rejected: "Rejected" }[verification?.status] || "Not Submitted")}
                                        </span>
                                        {!verification && !verificationError && <p>No Barangay ID has been submitted yet.</p>}
                                        {verification?.status === "rejected" && <p>Reason: {verification.rejection_reason}</p>}
                                        {verification?.barangay_id_path && (
                                            <button type="button" onClick={viewBarangayId} disabled={imageLoading || reviewing || !!decision}>
                                                <FontAwesomeIcon icon={faEye} /> {imageLoading ? "Opening..." : idUrl ? "Reload Barangay ID" : "View Barangay ID"}
                                            </button>
                                        )}
                                        {idUrl && (
                                            <div className="resident-id-image-panel">
                                                <button type="button" className="resident-id-expand-button"
                                                    aria-label="Open full Barangay ID photo"
                                                    aria-haspopup="dialog"
                                                    onClick={() => { setIdZoom(false); setShowFullId(true); }}>
                                                    <img src={idUrl} alt="Submitted Barangay ID" onLoad={() => setImageViewed(true)} onError={() => { setImageViewed(false); setDecision(null); setVerificationError("Image could not be loaded. Click Reload Barangay ID."); }} />
                                                    <span><FontAwesomeIcon icon={faEye} /> Click to enlarge</span>
                                                </button>
                                                <button type="button" onClick={() => { setIdUrl(""); setImageViewed(false); setDecision(null); }} disabled={reviewing}>Hide ID</button>
                                            </div>
                                        )}
                                        {verification?.status === "pending" && !decision && (
                                            <>
                                                {!imageViewed && <p>View the ID before confirming or rejecting it.</p>}
                                                <div className="resident-id-actions">
                                                    <button type="button" className="resident-id-confirm" disabled={!imageViewed || reviewing} onClick={() => { setVerificationError(""); setDecision("verified"); }}>Confirm ID</button>
                                                    <button type="button" className="resident-id-reject" disabled={!imageViewed || reviewing} onClick={() => { setVerificationError(""); setDecision("rejected"); }}>Reject ID</button>
                                                </div>
                                            </>
                                        )}
                                        {decision && (
                                            <div className="resident-id-decision">
                                                <p>{decision === "verified" ? "Confirm that you have reviewed this resident's Barangay ID?" : "Why is this Barangay ID being rejected?"}</p>
                                                {decision === "rejected" && <textarea aria-label="Rejection reason" value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} maxLength={1000} disabled={reviewing} placeholder="Enter rejection reason" />}
                                                <div className="resident-id-actions">
                                                    <button type="button" disabled={reviewing} onClick={() => { setDecision(null); setRejectionReason(""); }}>Cancel</button>
                                                    <button type="button" className={decision === "verified" ? "resident-id-confirm" : "resident-id-reject"} disabled={reviewing || !imageViewed || (decision === "rejected" && !rejectionReason.trim())} onClick={reviewBarangayId}>{reviewing ? "Saving..." : decision === "verified" ? "Confirm" : "Reject"}</button>
                                                </div>
                                            </div>
                                        )}
                                        <button type="button" disabled={reviewing || imageLoading} onClick={() => setVerificationRevision(v => v + 1)}>Refresh Status</button>
                                    </>
                                )}
                                {verificationError && <p className="resident-id-error" role="alert">{verificationError}</p>}
                                {verificationNotice && <p className="resident-id-success" role="status">{verificationNotice}</p>}
                            </section>
                        )}

                    </aside>

                    {/* Resident Reports */}
                    <main className="resident-profile-reports-container">

                        {/* Search and Filter */}
                        <div className="resident-profile-report-toolbar">

                            <div className="resident-profile-search">

                                <input
                                    type="text"
                                    placeholder="Search reports..."
                                    value={searchTerm}
                                    onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                    }
                                />

                                <FontAwesomeIcon icon={faSearch} />

                            </div>

                            <div className="RecordsAdminFilter-wrapper resident-profile-filter-wrapper">
                                <button ref={filterButtonRef} type="button"
                                    className="resident-profile-filter-button"
                                    aria-expanded={showFilter} aria-haspopup="dialog"
                                    onClick={() => setShowFilter(previous => !previous)}>
                                    {activeFilterCount ? `Filter (${activeFilterCount})` : "Filters"}
                                    <FontAwesomeIcon icon={faFilter} />
                                </button>
                                <RecordsAdminFilter isOpen={showFilter}
                                    profileMode={true}
                                    filters={appliedFilters}
                                    anchorRef={filterButtonRef}
                                    onClose={() => setShowFilter(false)}
                                    onApply={newFilters => setAppliedFilters({ ...DEFAULT_PROFILE_FILTERS, ...newFilters })}
                                />
                            </div>

                        </div>

                        {/* Loading */}
                        {loadingReports && (
                            <div className="resident-profile-loading">
                                Loading resident reports...
                            </div>
                        )}

                        {/* Error */}
                        {!loadingReports && reportError && (
                            <div className="resident-profile-error">
                                {reportError}
                            </div>
                        )}

                        {/* Reports */}
                        {!loadingReports && !reportError && (
                            <div className="resident-profile-report-groups">

                                {(typeFilter === "all" ||
                                    typeFilter === "community_complaint") &&
                                    renderReportSection(
                                        "Community Complaints",
                                        "community_complaint",
                                        filteredCommunityReports
                                    )
                                }

                                {(typeFilter === "all" ||
                                    typeFilter === "disaster_report") &&
                                    renderReportSection(
                                        "Disaster Reports",
                                        "disaster_report",
                                        filteredDisasterReports
                                    )
                                }

                            </div>
                        )}

                    </main>

                </div>

            </div>

            {showFullId && idUrl && (
                <dialog ref={idViewerRef} className="resident-id-full-viewer"
                    aria-label="Full Barangay ID photo"
                    onCancel={event => { event.preventDefault(); closeFullId(); }}
                    onClick={event => { event.stopPropagation(); if (event.target === event.currentTarget) closeFullId(); }}>
                    <div className="resident-id-viewer-content">
                        <header className="resident-id-viewer-toolbar">
                            <h2>Barangay ID — {displayName}</h2>
                            <div className="resident-id-viewer-controls">
                                <button type="button" aria-pressed={idZoom} onClick={() => setIdZoom(value => !value)}>{idZoom ? "Fit to screen" : "Zoom in"}</button>
                                <button type="button" onClick={closeFullId} autoFocus aria-label="Close full ID photo">Close ×</button>
                            </div>
                        </header>
                        <div className={`resident-id-viewer-image ${idZoom ? "is-zoomed" : ""}`}>
                            <img src={idUrl} alt="Full submitted Barangay ID" draggable={false}
                                onError={() => { closeFullId(); setImageViewed(false); setDecision(null); setVerificationError("Unable to load full image. Click Reload Barangay ID to refresh the secure link."); }} />
                        </div>
                    </div>
                </dialog>
            )}

        </div>
    );
}
