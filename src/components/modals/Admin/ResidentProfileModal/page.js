"use client";

import {
    useEffect,
    useId,
    useMemo,
    useRef,
    useState
} from "react";

import useScrollLock from "@/hooks/useScrollLock";

import BarangayIdReviewDialogs from "./BarangayIdReviewDialogs";

import RecordsAdminFilter, {
    DEFAULT_PROFILE_FILTERS
} from "@/components/modals/Records_AdminFilter/page";

import { createClient } from "@/lib/supabase/client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faArrowLeft,
    faEnvelope,
    faLocationDot,
    faPhone,
    faUsers,
    faUser,
    faTriangleExclamation,
    faEye,
    faSearch,
    faFilter,
    faCalendar,
    faIdCard
} from "@fortawesome/free-solid-svg-icons";

/* =========================================================
   CONFIGURATION
   ========================================================= */

const DEFAULT_AVATAR = "/images/default_profile.jpg";

const PAGE_SIZE = 500;

const statusLabels = {
    pending: "Pending",
    in_progress: "In Progress",
    resolved: "Resolved",
    rejected: "Rejected"
};

const priorityLabels = {
    urgent: "Urgent",
    attention_needed: "Attention Needed",
    non_urgent: "Non-Urgent"
};

const verificationLabels = {
    pending: "Pending Verification",
    verified: "Verified",
    rejected: "Rejected"
};

/* =========================================================
   HELPERS
   ========================================================= */

function formatDate(value) {
    if (!value) return "No date";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "No date";
    }

    return date.toLocaleDateString("en-PH", {
        month: "2-digit",
        day: "2-digit",
        year: "numeric"
    });
}

function normalize(value) {
    return String(value ?? "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");
}

/* =========================================================
   PROFILE AVATAR
   ========================================================= */

function ProfileAvatar({ src, name }) {
    const [imageSource, setImageSource] = useState(
        src || DEFAULT_AVATAR
    );

    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setImageSource(src || DEFAULT_AVATAR);
        setFailed(false);
    }, [src]);

    function handleError() {
        if (imageSource !== DEFAULT_AVATAR) {
            setImageSource(DEFAULT_AVATAR);
        } else {
            setFailed(true);
        }
    }

    return (
        <div className="resident-profile-avatar-container">

            {failed ? (
                <FontAwesomeIcon
                    icon={faUser}
                    aria-label={`${name}'s profile`}
                />
            ) : (
                <img
                    src={imageSource}
                    alt={`${name}'s profile`}
                    className="resident-profile-avatar"
                    onError={handleError}
                />
            )}

        </div>
    );
}

/* =========================================================
   RESIDENT PROFILE MODAL
   ========================================================= */

export default function ResidentProfileModal({
    resident,
    residentId: suppliedResidentId,
    onClose,
    onViewDetails
}) {
    const supabase = useMemo(
        () => createClient(),
        []
    );

    const dialogRef = useRef(null);
    const filterButtonRef = useRef(null);
    const idViewerRef = useRef(null);

    const titleId = useId();
    const descriptionId = useId();

    const residentId =
        typeof resident === "string"
            ? resident
            : resident?.id || suppliedResidentId;

    const isOfficial = [
        "admin",
        "barangay_official",
        "super_admin"
    ].includes(resident?.role);

    const accountType =
        resident?.role === "super_admin"
            ? "Super Admin"
            : isOfficial
                ? "Barangay Official"
                : "Registered Resident";

    const fullName = [
        resident?.first_name,
        resident?.last_name
    ].filter(Boolean).join(" ").trim();

    const displayName =
        fullName ||
        resident?.full_name ||
        "Resident";

    useScrollLock(true);

    /* =====================================================
       REPORT STATES
       ===================================================== */

    const [reports, setReports] = useState([]);

    const [loadingReports, setLoadingReports] =
        useState(true);

    const [reportError, setReportError] =
        useState("");

    const [searchTerm, setSearchTerm] =
        useState("");

    const [showFilter, setShowFilter] =
        useState(false);

    const [appliedFilters, setAppliedFilters] =
        useState({
            ...DEFAULT_PROFILE_FILTERS
        });

    const typeFilter =
        appliedFilters.type || "all";

    const activeFilterCount =
        Number(appliedFilters.sort !== "Newest") +
        Number(
            Boolean(appliedFilters.type) &&
            appliedFilters.type !== "all"
        ) +
        Number(Boolean(appliedFilters.status)) +
        Number(Boolean(appliedFilters.priority));

    /* =====================================================
       BARANGAY ID VERIFICATION STATES
       ===================================================== */

    const [verification, setVerification] =
        useState(null);

    const [verificationLoading, setVerificationLoading] =
        useState(true);

    const [verificationError, setVerificationError] =
        useState("");

    const [verificationNotice, setVerificationNotice] =
        useState("");

    const [verificationRevision, setVerificationRevision] =
        useState(0);

    const [idUrl, setIdUrl] =
        useState("");

    const [showFullId, setShowFullId] =
        useState(false);

    const [idZoom, setIdZoom] =
        useState(false);

    const [imageLoading, setImageLoading] =
        useState(false);

    const [imageViewed, setImageViewed] =
        useState(false);

    /* =====================================================
       VERIFICATION DECISION STATES
       ===================================================== */

    const [decision, setDecision] =
        useState(null);

    const [rejectionReason, setRejectionReason] =
        useState("");

    const [reviewing, setReviewing] =
        useState(false);

    /* =====================================================
       REQUEST PROTECTION
       ===================================================== */

    const reviewLock = useRef(false);
    const imageRequest = useRef(0);
    const mountedRef = useRef(false);

    const activeResident = useRef(residentId);

    activeResident.current = residentId;

    /* =====================================================
       NATIVE PROFILE DIALOG LIFECYCLE
       ===================================================== */

    useEffect(() => {
        mountedRef.current = true;

        const dialog = dialogRef.current;

        const previousFocus =
            document.activeElement;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        return () => {
            mountedRef.current = false;

            if (dialog?.open) {
                dialog.close();
            }

            if (
                previousFocus instanceof HTMLElement &&
                previousFocus.isConnected
            ) {
                previousFocus.focus();
            }
        };
    }, []);

    /* =====================================================
       CLOSE RESIDENT PROFILE
       ===================================================== */

    function requestClose() {
        if (
            reviewing ||
            reviewLock.current ||
            decision ||
            verificationNotice
        ) {
            return;
        }

        onClose?.();
    }

    /* =====================================================
       ESCAPE KEY HANDLING
       ===================================================== */

    function handleDialogCancel(event) {
        event.preventDefault();
        event.stopPropagation();

        if (
            reviewing ||
            reviewLock.current
        ) {
            return;
        }

        if (showFullId) {
            closeFullId();
            return;
        }

        if (decision) {
            cancelDecision();
            return;
        }

        if (verificationNotice) {
            handleDismissVerificationNotice();
            return;
        }

        if (showFilter) {
            setShowFilter(false);

            filterButtonRef.current?.focus();

            return;
        }

        requestClose();
    }

    function handleDialogKeyDown(event) {
        if (event.key !== "Escape") {
            return;
        }

        if (
            event.target.closest("dialog") !==
            dialogRef.current
        ) {
            return;
        }

        if (
            showFilter &&
            !showFullId &&
            !decision &&
            !verificationNotice
        ) {
            event.preventDefault();
            event.stopPropagation();

            setShowFilter(false);

            filterButtonRef.current?.focus();
        }
    }

    /* =====================================================
       FETCH BARANGAY ID VERIFICATION
       ===================================================== */

    useEffect(() => {
        let cancelled = false;

        imageRequest.current++;

        setVerification(null);
        setVerificationLoading(true);
        setVerificationError("");
        setVerificationNotice("");

        setShowFullId(false);
        setIdZoom(false);

        setIdUrl("");
        setImageViewed(false);
        setImageLoading(false);

        setDecision(null);
        setRejectionReason("");

        async function loadVerification() {
            try {
                if (
                    !residentId ||
                    isOfficial
                ) {
                    return;
                }

                const {
                    data,
                    error
                } = await supabase
                    .from("resident_verifications")
                    .select(`
                        resident_id,
                        barangay_id_path,
                        status,
                        submitted_at,
                        verified_by,
                        verified_at,
                        rejection_reason
                    `)
                    .eq(
                        "resident_id",
                        residentId
                    )
                    .maybeSingle();

                if (error) throw error;

                if (!cancelled) {
                    setVerification(data);
                }

            } catch (err) {
                if (!cancelled) {
                    setVerificationError(
                        err.message ||
                        "Unable to load verification."
                    );
                }

            } finally {
                if (!cancelled) {
                    setVerificationLoading(false);
                }
            }
        }

        loadVerification();

        return () => {
            cancelled = true;

            imageRequest.current++;
        };

    }, [
        supabase,
        residentId,
        isOfficial,
        verificationRevision
    ]);

    /* =====================================================
       FETCH SUBMITTED REPORTS
       ===================================================== */

    useEffect(() => {
        let cancelled = false;

        const controller =
            new AbortController();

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

                let offset = 0;

                const allReports = [];

                while (
                    !cancelled &&
                    !controller.signal.aborted
                ) {
                    let query = supabase
                        .from("reports")
                        .select("*")
                        .is("archived_at", null);

                    if (isOfficial) {
                        query = query
                            .eq(
                                "submitted_by",
                                residentId
                            )
                            .eq(
                                "submission_source",
                                "walk_in"
                            );
                    } else {
                        query = query
                            .eq(
                                "resident_id",
                                residentId
                            )
                            .eq(
                                "submission_source",
                                "online"
                            );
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
                        )
                        .abortSignal(controller.signal);

                    if (
                        cancelled ||
                        controller.signal.aborted
                    ) {
                        return;
                    }

                    if (error) throw error;

                    const batch = data || [];

                    allReports.push(...batch);

                    if (batch.length < PAGE_SIZE) {
                        break;
                    }

                    offset += PAGE_SIZE;
                }

                if (!cancelled) {
                    setReports(allReports);
                }

            } catch (err) {

                if (
                    cancelled ||
                    controller.signal.aborted
                ) {
                    return;
                }

                console.error(
                    "User reports loading error:",
                    err
                );

                setReportError(
                    "Unable to load submitted reports."
                );

            } finally {

                if (!cancelled) {
                    setLoadingReports(false);
                }
            }
        }

        loadReports();

        return () => {
            cancelled = true;

            controller.abort();
        };

    }, [
        supabase,
        residentId,
        isOfficial
    ]);

    /* =====================================================
       SEARCH AND FILTER REPORTS
       ===================================================== */

    const filteredReports = useMemo(() => {
        const search =
            searchTerm.trim().toLowerCase();

        const result = reports.filter(report => {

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

            const matchesSearch =
                searchableText.includes(search);

            const matchesStatus =
                !appliedFilters.status ||
                normalize(report.status) ===
                normalize(appliedFilters.status);

            const matchesPriority =
                !appliedFilters.priority ||
                normalize(report.priority) ===
                normalize(appliedFilters.priority);

            return (
                matchesType &&
                matchesSearch &&
                matchesStatus &&
                matchesPriority
            );
        });

        return result.sort((a, b) => {

            const dateA =
                new Date(a.created_at).getTime() || 0;

            const dateB =
                new Date(b.created_at).getTime() || 0;

            if (appliedFilters.sort === "A-Z") {
                return (
                    String(a.title || "").localeCompare(
                        String(b.title || ""),
                        undefined,
                        {
                            sensitivity: "base",
                            numeric: true
                        }
                    ) ||
                    dateB - dateA
                );
            }

            return appliedFilters.sort === "Oldest"
                ? dateA - dateB
                : dateB - dateA;
        });

    }, [
        reports,
        searchTerm,
        typeFilter,
        appliedFilters
    ]);

    /* =====================================================
       GROUP FILTERED REPORTS
       ===================================================== */

    const filteredCommunityReports =
        filteredReports.filter(
            report =>
                report.report_type ===
                "community_complaint"
        );

    const filteredDisasterReports =
        filteredReports.filter(
            report =>
                report.report_type ===
                "disaster_report"
        );

    /* =====================================================
       VIEW BARANGAY ID

       Secure signed URL from the private storage bucket.
       ===================================================== */

    async function viewBarangayId() {
        if (
            !verification?.barangay_id_path ||
            imageLoading ||
            reviewing ||
            reviewLock.current ||
            decision
        ) {
            return;
        }

        const request =
            ++imageRequest.current;

        setImageLoading(true);
        setImageViewed(false);
        setIdUrl("");

        setVerificationError("");
        setVerificationNotice("");

        try {
            const {
                data,
                error
            } = await supabase.storage
                .from("Barangay-ID")
                .createSignedUrl(
                    verification.barangay_id_path,
                    120
                );

            if (error) throw error;

            if (!data?.signedUrl) {
                throw new Error(
                    "Unable to open the ID image."
                );
            }

            if (
                mountedRef.current &&
                request === imageRequest.current
            ) {
                setIdUrl(data.signedUrl);
            }

        } catch (err) {

            if (
                mountedRef.current &&
                request === imageRequest.current
            ) {
                setVerificationError(
                    err.message ||
                    "Unable to open the ID image."
                );
            }

        } finally {

            if (
                mountedRef.current &&
                request === imageRequest.current
            ) {
                setImageLoading(false);
            }
        }
    }

    /* =====================================================
       HIDE BARANGAY ID
       ===================================================== */

    function hideBarangayId() {
        if (
            reviewing ||
            reviewLock.current ||
            decision
        ) {
            return;
        }

        imageRequest.current++;

        setIdUrl("");
        setImageViewed(false);
        setImageLoading(false);

        setDecision(null);
        setRejectionReason("");

        setVerificationError("");
    }

    /* =====================================================
       FULL BARANGAY ID VIEWER
       ===================================================== */

    useEffect(() => {
        const dialog = idViewerRef.current;

        if (
            !showFullId ||
            !idUrl ||
            !dialog
        ) {
            return;
        }

        const previousFocus =
            document.activeElement;

        if (!dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog.open) {
                dialog.close();
            }

            if (
                previousFocus instanceof HTMLElement &&
                previousFocus.isConnected
            ) {
                previousFocus.focus();
            }
        };

    }, [
        showFullId,
        idUrl
    ]);

    function closeFullId() {
        setShowFullId(false);
        setIdZoom(false);
    }

    function handleIdImageError() {
        setImageViewed(false);

        if (!reviewLock.current) {
            setDecision(null);
        }

        setVerificationError(
            "Image could not be loaded. Click Reload Barangay ID to refresh the secure link."
        );
    }

    /* =====================================================
       OPEN VERIFICATION DECISION MODAL
       ===================================================== */

    function selectDecision(value) {
        if (
            reviewing ||
            reviewLock.current ||
            !imageViewed ||
            verification?.status !== "pending" ||
            !["verified", "rejected"].includes(value)
        ) {
            return;
        }

        setShowFilter(false);

        setVerificationError("");
        setVerificationNotice("");
        setRejectionReason("");

        setDecision(value);
    }

    /* =====================================================
       CANCEL VERIFICATION DECISION
       ===================================================== */

    function cancelDecision() {
        if (
            reviewing ||
            reviewLock.current
        ) {
            return;
        }

        setDecision(null);
        setRejectionReason("");
        setVerificationError("");
    }

    /* =====================================================
       DISMISS VERIFICATION SUCCESS MODAL
       ===================================================== */

    function handleDismissVerificationNotice() {
        if (
            reviewing ||
            reviewLock.current
        ) {
            return;
        }

        setVerificationNotice("");

        setVerificationRevision(
            previous => previous + 1
        );
    }

    /* =====================================================
       REFRESH VERIFICATION AFTER AN ERROR
       ===================================================== */

    function handleRefreshVerification() {
        if (
            reviewing ||
            reviewLock.current
        ) {
            return;
        }

        setDecision(null);
        setRejectionReason("");
        setVerificationError("");
        setVerificationNotice("");

        setVerificationRevision(
            previous => previous + 1
        );
    }

    /* =====================================================
       CONFIRM OR REJECT BARANGAY ID

       Existing Supabase RPC and parameter names retained.
       ===================================================== */

    async function reviewBarangayId() {
        if (
            reviewLock.current ||
            reviewing ||
            !["verified", "rejected"].includes(decision) ||
            !imageViewed ||
            verification?.status !== "pending" ||
            verification.resident_id !== residentId
        ) {
            return;
        }

        if (
            decision === "rejected" &&
            !rejectionReason.trim()
        ) {
            setVerificationError(
                "Please enter a rejection reason."
            );

            return;
        }

        reviewLock.current = true;

        setReviewing(true);
        setVerificationError("");
        setVerificationNotice("");

        const reviewedId =
            residentId;

        const submittedDecision =
            decision;

        const submittedReason =
            submittedDecision === "rejected"
                ? rejectionReason.trim()
                : null;

        const reviewedPath =
            verification.barangay_id_path;

        try {
            const {
                error
            } = await supabase.rpc(
                "review_barangay_id",
                {
                    p_resident_id: reviewedId,

                    p_file_path: reviewedPath,

                    p_decision: submittedDecision,

                    p_rejection_reason:
                        submittedReason
                }
            );

            if (error) throw error;

            if (
                !mountedRef.current ||
                activeResident.current !== reviewedId
            ) {
                return;
            }

            /* =============================================
               UPDATE LOCAL VERIFICATION STATUS
               ============================================= */

            setVerification(previous =>

                previous?.resident_id === reviewedId

                    ? {
                        ...previous,

                        status: submittedDecision,

                        rejection_reason:
                            submittedReason
                    }

                    : previous
            );

            /* =============================================
               CLOSE THE DECISION MODAL
               ============================================= */

            setDecision(null);
            setRejectionReason("");

            closeFullId();

            setIdUrl("");
            setImageViewed(false);

            imageRequest.current++;

            /* =============================================
               SHOW SUCCESS MODAL
               ============================================= */

            setVerificationNotice(
                submittedDecision === "verified"

                    ? "Barangay ID confirmed successfully."

                    : "Barangay ID rejected successfully."
            );

        } catch (err) {

            if (
                mountedRef.current &&
                activeResident.current === reviewedId
            ) {
                setVerificationError(
                    err.message ||
                    "Unable to review Barangay ID. Refresh the status before retrying."
                );
            }

        } finally {

            reviewLock.current = false;

            if (mountedRef.current) {
                setReviewing(false);
            }
        }
    }

    /* =====================================================
       VIEW REPORT DETAILS
       ===================================================== */

    function handleViewDetails(report) {
        if (
            reviewing ||
            reviewLock.current ||
            decision ||
            verificationNotice ||
            typeof onViewDetails !== "function"
        ) {
            return;
        }

        onViewDetails(report);
    }

    /* =====================================================
       REPORT CARD
       ===================================================== */

    function renderReportCard(report) {
        return (
            <div
                className="resident-profile-report-card"
                key={report.id}
            >

                <div className="resident-profile-report-information">

                    <h4 title={report.title}>
                        {report.title || "Untitled Report"}
                    </h4>

                    <div className="resident-profile-report-meta">

                        <span
                            className={`report-status status-${report.status}`}
                        >
                            {statusLabels[report.status] ||
                                report.status ||
                                "Unknown"}
                        </span>

                        <span
                            className={`report-priority priority-${report.priority}`}
                        >
                            {priorityLabels[report.priority] ||
                                report.priority ||
                                "Not specified"}
                        </span>

                    </div>

                    <p className="resident-profile-report-date">

                        <FontAwesomeIcon
                            icon={faCalendar}
                            aria-hidden="true"
                        />

                        {formatDate(report.created_at)}

                    </p>

                </div>

                <button
                    type="button"
                    className="resident-profile-view-details-button"
                    onClick={() =>
                        handleViewDetails(report)
                    }
                    disabled={
                        reviewing ||
                        typeof onViewDetails !== "function"
                    }
                    title={
                        typeof onViewDetails !== "function"
                            ? "Report details are unavailable here."
                            : "View report details"
                    }
                >
                    <FontAwesomeIcon
                        icon={faEye}
                        aria-hidden="true"
                    />

                    View Details

                </button>

            </div>
        );
    }

    /* =====================================================
       REPORT SECTION

       Retains the approved independent scrolling containers.
       ===================================================== */

    function renderReportSection(
        title,
        type,
        sectionReports
    ) {
        return (
            <section
                className="resident-profile-report-section"
                key={type}
            >

                <div className="resident-profile-report-section-header">

                    <div className="resident-profile-report-section-title">

                        <FontAwesomeIcon
                            icon={
                                type === "disaster_report"
                                    ? faTriangleExclamation
                                    : faUsers
                            }
                            aria-hidden="true"
                        />

                        <h3>{title}</h3>

                    </div>

                    <span className="resident-profile-report-total">
                        Total: {sectionReports.length}
                    </span>

                </div>

                <div className="resident-profile-report-list">

                    {sectionReports.length > 0 ? (

                        sectionReports.map(
                            renderReportCard
                        )

                    ) : (

                        <p className="resident-profile-empty-reports">

                            No {title.toLowerCase()} found.

                        </p>

                    )}

                </div>

            </section>
        );
    }

    /* =====================================================
       MAIN INTERFACE
       ===================================================== */

    return (
        <dialog
            ref={dialogRef}
            className="resident-profile-modal-overlay"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            onCancel={handleDialogCancel}
            onKeyDown={handleDialogKeyDown}
            onClick={event => {

                event.stopPropagation();

                if (
                    event.target === event.currentTarget
                ) {
                    requestClose();
                }
            }}
        >

            <div className="resident-profile-modal">

                {/* =========================================
                   MODAL HEADER
                   ========================================= */}

                <header className="resident-profile-modal-header">

                    <button
                        type="button"
                        className="resident-profile-back-button"
                        onClick={requestClose}
                        disabled={reviewing}
                        aria-label="Close resident profile"
                        autoFocus
                    >
                        <FontAwesomeIcon
                            icon={faArrowLeft}
                            aria-hidden="true"
                        />
                    </button>

                    <div>

                        <h2 id={titleId}>

                            {isOfficial

                                ? "Official's Profile"

                                : "Resident's Profile"}

                        </h2>

                        <p id={descriptionId}>

                            View user information and submitted reports.

                        </p>

                    </div>

                </header>

                {/* =========================================
                   MODAL CONTENT
                   ========================================= */}

                <div className="resident-profile-modal-content">

                    {/* =====================================
                       LEFT COLUMN — PROFILE INFORMATION
                       ===================================== */}

                    <aside className="resident-profile-information">

                        <ProfileAvatar
                            src={resident?.profile_photo_url}
                            name={displayName}
                        />

                        <h3>{displayName}</h3>

                        <span
                            className={`resident-profile-account-type${
                                isOfficial
                                    ? " official-account"
                                    : ""
                            }`}
                        >
                            {accountType}
                        </span>

                        {/* =================================
                           CONTACT INFORMATION
                           ================================= */}

                        <div className="resident-profile-contact-list">

                            {/* Email */}

                            <div className="resident-profile-contact-item">

                                <FontAwesomeIcon
                                    icon={faEnvelope}
                                    aria-hidden="true"
                                />

                                <span>
                                    {resident?.email ||
                                        "No email provided"}
                                </span>

                            </div>

                            {/* Address */}

                            <div className="resident-profile-contact-item">

                                <FontAwesomeIcon
                                    icon={faLocationDot}
                                    aria-hidden="true"
                                />

                                <span>
                                    {resident?.address ||
                                        "No address provided"}
                                </span>

                            </div>

                            {/* Phone Number */}

                            <div className="resident-profile-contact-item">

                                <FontAwesomeIcon
                                    icon={faPhone}
                                    aria-hidden="true"
                                />

                                <span>
                                    {resident?.phone_number ||
                                        "No phone number"}
                                </span>

                            </div>

                        </div>

                        {/* =================================
                           BARANGAY ID VERIFICATION
                           ================================= */}

                        {!isOfficial && residentId && (

                            <section
                                className="resident-id-review"
                                aria-label="Barangay ID verification"
                                aria-busy={
                                    verificationLoading ||
                                    reviewing
                                }
                            >

                                <h4>

                                    <FontAwesomeIcon
                                        icon={faIdCard}
                                        aria-hidden="true"
                                    />

                                    Barangay ID Verification

                                </h4>

                                {verificationLoading ? (

                                    <p role="status">

                                        Loading verification...

                                    </p>

                                ) : (

                                    <>

                                        {/* =================
                                           VERIFICATION STATUS
                                           ================= */}

                                        <span
                                            className={`resident-id-status resident-id-status-${
                                                verificationError &&
                                                !verification

                                                    ? "unknown"

                                                    : verification?.status ||
                                                    "missing"
                                            }`}
                                        >

                                            {verificationError &&
                                                !verification

                                                ? "Status unavailable"

                                                : verificationLabels[
                                                    verification?.status
                                                ] ||
                                                "Not Submitted"}

                                        </span>

                                        {/* =================
                                           NO SUBMITTED ID
                                           ================= */}

                                        {!verification &&
                                            !verificationError && (

                                                <p>

                                                    No Barangay ID has been submitted yet.

                                                </p>

                                            )}

                                        {/* =================
                                           REJECTION REASON
                                           ================= */}

                                        {verification?.status ===
                                            "rejected" && (

                                                <p>

                                                    Reason: {verification.rejection_reason ||
                                                        "No reason provided."}

                                                </p>

                                            )}

                                        {/* =================
                                           VIEW ID BUTTON
                                           ================= */}

                                        {verification?.barangay_id_path && (

                                            <button
                                                type="button"
                                                onClick={viewBarangayId}
                                                disabled={
                                                    imageLoading ||
                                                    reviewing ||
                                                    Boolean(decision) ||
                                                    Boolean(
                                                        verificationNotice
                                                    )
                                                }
                                            >

                                                <FontAwesomeIcon
                                                    icon={faEye}
                                                />

                                                {imageLoading

                                                    ? "Opening..."

                                                    : idUrl

                                                        ? "Reload Barangay ID"

                                                        : "View Barangay ID"}

                                            </button>

                                        )}

                                        {/* =================
                                           ID IMAGE PREVIEW
                                           ================= */}

                                        {idUrl && (

                                            <div className="resident-id-image-panel">

                                                <button
                                                    type="button"
                                                    className="resident-id-expand-button"
                                                    aria-label="Open full Barangay ID photo"
                                                    aria-haspopup="dialog"
                                                    disabled={
                                                        reviewing ||
                                                        Boolean(decision)
                                                    }
                                                    onClick={() => {

                                                        setIdZoom(false);

                                                        setShowFullId(true);
                                                    }}
                                                >

                                                    <img
                                                        src={idUrl}
                                                        alt="Submitted Barangay ID"
                                                        onLoad={() =>
                                                            setImageViewed(true)
                                                        }
                                                        onError={
                                                            handleIdImageError
                                                        }
                                                    />

                                                    <span>

                                                        <FontAwesomeIcon
                                                            icon={faEye}
                                                        />

                                                        Click to enlarge

                                                    </span>

                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={hideBarangayId}
                                                    disabled={
                                                        reviewing ||
                                                        Boolean(decision)
                                                    }
                                                >
                                                    Hide ID
                                                </button>

                                            </div>

                                        )}

                                        {/* =================
                                           REVIEW ACTIONS

                                           Opens dedicated
                                           verification dialogs.
                                           ================= */}

                                        {verification?.status ===
                                            "pending" && (

                                                <>

                                                    {!imageViewed && (

                                                        <p>

                                                            View the ID before confirming or rejecting it.

                                                        </p>

                                                    )}

                                                    <div className="resident-id-actions">

                                                        {/* Confirm ID */}

                                                        <button
                                                            type="button"
                                                            className="resident-id-confirm"
                                                            disabled={
                                                                !imageViewed ||
                                                                reviewing ||
                                                                Boolean(decision)
                                                            }
                                                            onClick={() =>
                                                                selectDecision(
                                                                    "verified"
                                                                )
                                                            }
                                                        >
                                                            Confirm ID
                                                        </button>

                                                        {/* Reject ID */}

                                                        <button
                                                            type="button"
                                                            className="resident-id-reject"
                                                            disabled={
                                                                !imageViewed ||
                                                                reviewing ||
                                                                Boolean(decision)
                                                            }
                                                            onClick={() =>
                                                                selectDecision(
                                                                    "rejected"
                                                                )
                                                            }
                                                        >
                                                            Reject ID
                                                        </button>

                                                    </div>

                                                </>

                                            )}

                                        {/* =================
                                           REFRESH VERIFICATION
                                           ================= */}

                                        <button
                                            type="button"
                                            disabled={
                                                reviewing ||
                                                imageLoading ||
                                                Boolean(decision) ||
                                                Boolean(
                                                    verificationNotice
                                                )
                                            }
                                            onClick={
                                                handleRefreshVerification
                                            }
                                        >
                                            Refresh Status
                                        </button>

                                    </>

                                )}

                                {/* =========================
                                   VERIFICATION FEEDBACK

                                   Review errors appear inside
                                   the dedicated decision modal.
                                   ========================= */}

                                {verificationError &&
                                    !decision && (

                                        <p
                                            className="resident-id-error"
                                            role="alert"
                                        >
                                            {verificationError}
                                        </p>

                                    )}

                            </section>

                        )}

                    </aside>

                    {/* =====================================
                       RIGHT COLUMN — REPORT HISTORY
                       ===================================== */}

                    <main className="resident-profile-reports-container">

                        {/* =================================
                           SEARCH AND FILTERS
                           ================================= */}

                        <div className="resident-profile-report-toolbar">

                            <div className="resident-profile-search">

                                <input
                                    type="search"
                                    aria-label="Search resident reports"
                                    placeholder="Search reports..."
                                    value={searchTerm}
                                    onChange={event =>
                                        setSearchTerm(
                                            event.target.value
                                        )
                                    }
                                />

                                <FontAwesomeIcon
                                    icon={faSearch}
                                    aria-hidden="true"
                                />

                            </div>

                            <div className="RecordsAdminFilter-wrapper resident-profile-filter-wrapper">

                                <button
                                    ref={filterButtonRef}
                                    type="button"
                                    className="resident-profile-filter-button"
                                    aria-expanded={showFilter}
                                    aria-haspopup="dialog"
                                    onClick={() =>
                                        setShowFilter(
                                            previous => !previous
                                        )
                                    }
                                >

                                    {activeFilterCount

                                        ? `Filter (${activeFilterCount})`

                                        : "Filters"}

                                    <FontAwesomeIcon
                                        icon={faFilter}
                                        aria-hidden="true"
                                    />

                                </button>

                                <RecordsAdminFilter
                                    isOpen={showFilter}
                                    profileMode={true}
                                    filters={appliedFilters}
                                    anchorRef={filterButtonRef}
                                    onClose={() =>
                                        setShowFilter(false)
                                    }
                                    onApply={newFilters =>
                                        setAppliedFilters({
                                            ...DEFAULT_PROFILE_FILTERS,
                                            ...newFilters
                                        })
                                    }
                                />

                            </div>

                        </div>

                        {/* =================================
                           REPORT LOADING STATE
                           ================================= */}

                        {loadingReports && (

                            <div
                                className="resident-profile-loading"
                                role="status"
                            >
                                Loading resident reports...
                            </div>

                        )}

                        {/* =================================
                           REPORT ERROR STATE
                           ================================= */}

                        {!loadingReports &&
                            reportError && (

                                <div
                                    className="resident-profile-error"
                                    role="alert"
                                >
                                    {reportError}
                                </div>

                            )}

                        {/* =================================
                           REPORT GROUPS

                           Community Complaints and Disaster
                           Reports retain independent scrolling.
                           ================================= */}

                        {!loadingReports &&
                            !reportError && (

                                <div className="resident-profile-report-groups">

                                    {(typeFilter === "all" ||
                                        typeFilter ===
                                        "community_complaint") &&

                                        renderReportSection(
                                            "Community Complaints",
                                            "community_complaint",
                                            filteredCommunityReports
                                        )
                                    }

                                    {(typeFilter === "all" ||
                                        typeFilter ===
                                        "disaster_report") &&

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

            {/* =============================================
               BARANGAY ID VERIFICATION DIALOGS

               Confirmation
               Rejection with required reason
               Success notification
               Error feedback
               ============================================= */}

            <BarangayIdReviewDialogs

                decision={decision}

                rejectionReason={rejectionReason}

                onReasonChange={setRejectionReason}

                reviewing={reviewing}

                imageViewed={imageViewed}

                error={verificationError}

                notice={verificationNotice}

                status={verification?.status}

                onCancel={cancelDecision}

                onConfirm={reviewBarangayId}

                onRefresh={handleRefreshVerification}

                onDismissNotice={
                    handleDismissVerificationNotice
                }

            />

            {/* =============================================
               FULL BARANGAY ID IMAGE VIEWER
               ============================================= */}

            {showFullId && idUrl && (

                <dialog
                    ref={idViewerRef}
                    className="resident-id-full-viewer"
                    aria-label="Full Barangay ID photo"
                    onCancel={event => {

                        event.preventDefault();
                        event.stopPropagation();

                        closeFullId();
                    }}
                    onClick={event => {

                        event.stopPropagation();

                        if (
                            event.target === event.currentTarget
                        ) {
                            closeFullId();
                        }
                    }}
                >

                    <div className="resident-id-viewer-content">

                        {/* =============================
                           FULL IMAGE HEADER
                           ============================= */}

                        <header className="resident-id-viewer-toolbar">

                            <h2>

                                Barangay ID — {displayName}

                            </h2>

                            <div className="resident-id-viewer-controls">

                                {/* Zoom */}

                                <button
                                    type="button"
                                    aria-pressed={idZoom}
                                    onClick={() =>
                                        setIdZoom(
                                            value => !value
                                        )
                                    }
                                >

                                    {idZoom

                                        ? "Fit to screen"

                                        : "Zoom in"}

                                </button>

                                {/* Close */}

                                <button
                                    type="button"
                                    onClick={closeFullId}
                                    autoFocus
                                    aria-label="Close full ID photo"
                                >
                                    Close ×
                                </button>

                            </div>

                        </header>

                        {/* =============================
                           FULL BARANGAY ID IMAGE
                           ============================= */}

                        <div
                            className={`resident-id-viewer-image${
                                idZoom
                                    ? " is-zoomed"
                                    : ""
                            }`}
                        >

                            <img
                                src={idUrl}
                                alt="Full submitted Barangay ID"
                                draggable={false}
                                onError={() => {

                                    closeFullId();

                                    handleIdImageError();
                                }}
                            />

                        </div>

                    </div>

                </dialog>

            )}

        </dialog>
    );
}