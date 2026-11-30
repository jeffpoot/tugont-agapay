"use client";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import ReportPhoto from "@/components/reports/ReportPhoto/page";
import { createClient } from "@/lib/supabase/client";
import MapModal from "@/components/map/page";
import MapPreviewWrapper from "@/components/map/MapPreviewWrapper";
import ResolveSubmissionModal from "@/components/modals/Admin/ResolveSubmissionModal/page";
import RejectionRequest from "@/components/modals/Admin/RejectionRequest/page";
import ReportPriority from "@/components/reports/ReportPriority/page";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faArrowLeft,
    faFileLines,
    faLocationDot,
    faUser,
    faImages,
    faEye,
    faCheckCircle,
    faClock,
    faTriangleExclamation,
    faCircleInfo,
    faSpinner,
    faCircleXmark,
    faUserTie,
    faPhone,
    faBuilding,
    faMobileScreen,
    faUsers
} from "@fortawesome/free-solid-svg-icons";
/* =====================================================================
   REPORT STATUS AND PRIORITY LABELS
   ===================================================================== */
const statusLabels = {
    pending: "Pending",
    in_progress: "In Progress",
    rejected: "Rejected",
    resolved: "Resolved"
};
const statusIcons = {
    pending: faClock,
    in_progress: faSpinner,
    rejected: faCircleXmark,
    resolved: faCheckCircle
};
const statusClasses = {
    pending: "status-pending",
    in_progress: "status-progress",
    rejected: "status-rejected",
    resolved: "status-resolved"
};
/* =====================================================================
   HELPER FUNCTIONS
   ===================================================================== */
function formatDate(value) {
    if (!value) return "Not provided";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return "Not provided";
    }
    return date.toLocaleDateString("en-PH", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "Asia/Manila"
    });
}
function formatDateTime(value) {
    if (!value) return "Not provided";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return "Not provided";
    }
    return date.toLocaleString("en-PH", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Manila"
    });
}
function getTimestamp(value) {
    if (!value) return 0;
    const timestamp = new Date(value).getTime();
    return Number.isFinite(timestamp)
        ? timestamp
        : 0;
}
function isValidCoordinate(value) {
    return (
        value !== null &&
        value !== undefined &&
        value !== "" &&
        Number.isFinite(Number(value))
    );
}
/* ---------- Extract Supabase Storage Path ---------- */
function getStoragePath(fileUrl) {
    if (!fileUrl) return null;
    let path = String(fileUrl).trim();
    try {
        if (/^https?:\/\//i.test(path)) {
            const url = new URL(path);
            const marker = "/storage/v1/object/";
            const index = url.pathname.indexOf(marker);
            if (index === -1) return null;
            const storagePath = url.pathname.substring(
                index + marker.length
            );
            const match = storagePath.match(
                /^(?:public|sign|authenticated)\/report-attachments\/(.+)$/
            );
            if (!match) return null;
            path = match[1];
        } else {
            path = path
                .replace(/^\/+/, "")
                .replace(/^report-attachments\//, "");
        }
        return decodeURIComponent(path);
    } catch (error) {
        console.error(
            "Invalid attachment path:",
            error
        );
        return null;
    }
}
/* =====================================================================
   MAIN REPORT DETAILS MODAL
   ===================================================================== */
export default function ReportDetailsModal({
    report,
    onClose,
    onAccept,
    onWithdraw,
    onResolve,
    onReject,
    onViewProfile,
    readOnly = false
}) {
    const supabase = useMemo(
        () => createClient(),
        []
    );
    /* =================================================================
       RESIDENT INFORMATION STATES
       ================================================================= */
    const [submitter, setSubmitter] = useState(null);
    const [loadingSubmitter, setLoadingSubmitter] =
        useState(true);
    const [submitterError, setSubmitterError] =
        useState("");
    /* =================================================================
       ATTACHMENT STATES
       ================================================================= */
    const [photos, setPhotos] =
        useState([]);
    const [loadingPhotos, setLoadingPhotos] =
        useState(true);
    const [photoError, setPhotoError] =
        useState("");
    /* =================================================================
       MODAL STATES
       ================================================================= */
    const [isMapOpen, setIsMapOpen] =
        useState(false);
    const [showResolveModal, setShowResolveModal] =
        useState(false);
    const [showRejectionModal, setShowRejectionModal] =
        useState(false);
    const [submittingDecision, setSubmittingDecision] =
        useState(false);
    /* =================================================================
       SUPER ADMIN APPROVAL STATES
       ================================================================= */
    const [pendingSubmission, setPendingSubmission] =
        useState(null);
    const [returnedSubmission, setReturnedSubmission] =
        useState(null);
    const [checkingSubmission, setCheckingSubmission] =
        useState(true);
    const [submissionError, setSubmissionError] =
        useState("");
    const [currentOfficialId, setCurrentOfficialId] =
        useState(null);
    const [currentOfficialRole, setCurrentOfficialRole] =
        useState(null);
    const [activeAssignment, setActiveAssignment] =
        useState(null);
    /* =================================================================
       REPORT ASSIGNMENT AND STATUS CONDITIONS
       ================================================================= */
    const isDisasterReport =
        report?.report_type === "disaster_report";
    const isWalkInReport =
        report?.submission_source === "walk_in";
    /*
        Online report:
        Fetch the resident's profile.
        Walk-in report:
        Fetch the barangay official who encoded the case.
    */
    const submitterId = isWalkInReport
        ? report?.submitted_by
        : report?.resident_id || report?.submitted_by;
    /* ========================================================
       REPORT STATUS
       ======================================================== */
    const status = String(report?.status || "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");
    const isAssigned = Boolean(
        activeAssignment?.official_id ||
        report?.assigned_official_id ||
        report?.assigned_official ||
        report?.is_assigned
    );
    const isClosed = [
        "resolved",
        "rejected"
    ].includes(status);
    const [printDecision, setPrintDecision] = useState(null);
    const [printError, setPrintError] = useState("");
    const [printing, setPrinting] = useState(false);
    const canPrint = isClosed && !report?.archived_at &&
        printDecision?.reportId === report?.id && printDecision?.status === status &&
        !loadingPhotos && !loadingSubmitter && !printing;

    useEffect(() => {
        let cancelled = false;
        setPrintDecision(null);
        setPrintError("");
        if (!isClosed || !report?.id || report.archived_at) return;
        async function loadApprovedDecision() {
            try {
                const resolved = status === "resolved";
                const { data: decision, error } = await supabase
                    .from(resolved ? "report_resolutions" : "report_rejections")
                    .select(resolved
                        ? "id,resolution_details,evidence_urls,submitted_by,submitted_at,reviewed_by,reviewed_at,review_explanation"
                        : "id,rejection_reason,additional_details,attachment_urls,rejected_by,rejected_at,reviewed_by,reviewed_at,review_explanation")
                    .eq("report_id", report.id)
                    .eq("approval_status", "approved")
                    .order("reviewed_at", { ascending: false, nullsFirst: false })
                    .limit(1).maybeSingle();
                if (error) throw error;
                if (!decision || !decision.reviewed_at || !decision.reviewed_by) {
                    throw new Error("The approved decision could not be verified. Printing is unavailable.");
                }
                const officialId = resolved ? decision.submitted_by : decision.rejected_by;
                const ids = [...new Set([officialId, decision.reviewed_by].filter(Boolean))];
                const { data: people, error: profileError } = await supabase.from("profiles")
                    .select("id,first_name,last_name").in("id", ids);
                if (profileError) throw profileError;
                const name = id => {
                    const person = (people || []).find(item => item.id === id);
                    return person ? [person.first_name, person.last_name].filter(Boolean).join(" ") : "Name unavailable";
                };
                let raw = resolved ? decision.evidence_urls : decision.attachment_urls;
                if (typeof raw === "string") { try { raw = JSON.parse(raw); } catch { /* single path */ } }
                const files = raw ? (Array.isArray(raw) ? raw : [raw]) : [];
                const evidence = await Promise.all(files.map(async (item, index) => {
                    const url = typeof item === "string" ? item : item?.file_url || item?.url || item?.file_path || item?.path;
                    const path = getStoragePath(url);
                    const fileName = item?.file_name || item?.name || path?.split("/").pop() || `Attachment ${index + 1}`;
                    const pdf = item?.file_type === "application/pdf" || /\.pdf$/i.test(fileName);
                    if (!path) return { fileName, pdf, src: null };
                    const { data } = await supabase.storage.from("report-attachments").createSignedUrl(path, 3600);
                    return { fileName, pdf, fileType: item?.file_type, src: data?.signedUrl || null };
                }));
                if (!cancelled) setPrintDecision({ reportId: report.id, status, decision, evidence,
                    officialName: name(officialId), reviewerName: name(decision.reviewed_by) });
            } catch (error) {
                if (!cancelled) setPrintError(error.message || "Unable to verify final approval.");
            }
        }
        loadApprovedDecision();
        return () => { cancelled = true; };
    }, [supabase, report?.id, report?.archived_at, status, isClosed]);

    async function handlePrintReport() {
        if (!canPrint) return;
        setPrinting(true);
        try {
            const { data, error } = await supabase.from("reports").select("status,archived_at").eq("id", report.id).single();
            if (error || data?.status !== status || data?.archived_at) {
                setPrintError("The report status could not be verified. Refresh the report before printing.");
                setPrintDecision(null);
                return;
            }
            const images = Array.from(document.querySelectorAll(".official-print-document img"));
            await Promise.allSettled(images.map(image => { image.loading = "eager"; return image.decode(); }));
            window.print();
        } catch (error) {
            setPrintError("Unable to prepare the report for printing.");
        } finally { setPrinting(false); }
    }
    const isBarangayOfficial =
        currentOfficialRole === "barangay_official";
    const isAssignedToCurrentOfficial =
        Boolean(currentOfficialId) &&
        activeAssignment?.official_id === currentOfficialId;
    /* ---------- Resolve and Reject Conditions ---------- */
    const canSubmitDecision =
        !readOnly &&
        isAssigned &&
        isAssignedToCurrentOfficial &&
        isBarangayOfficial &&
        !isClosed &&
        !report?.archived_at &&
        status === "in_progress" &&
        !checkingSubmission &&
        !pendingSubmission &&
        !submissionError;
    /* ---------- Withdraw Conditions ---------- */
    const canWithdraw =
        !readOnly &&
        isAssigned &&
        isAssignedToCurrentOfficial &&
        isBarangayOfficial &&
        !isClosed &&
        !report?.archived_at &&
        status === "in_progress" &&
        !checkingSubmission &&
        !pendingSubmission &&
        !submissionError &&
        !submittingDecision;
    /* ---------- Accept Conditions ---------- */
    const canAccept =
        !readOnly &&
        !isAssigned &&
        !isClosed &&
        !report?.archived_at &&
        status === "pending" &&
        Boolean(currentOfficialId) &&
        isBarangayOfficial &&
        !checkingSubmission &&
        !submissionError &&
        !submittingDecision;
    /* ---------- Map Conditions ---------- */
    const hasCoordinates =
        isValidCoordinate(report?.latitude) &&
        isValidCoordinate(report?.longitude) &&
        Math.abs(Number(report.latitude)) <= 90 &&
        Math.abs(Number(report.longitude)) <= 180;
    /* ========================================================
       FETCH REPORT SUBMITTER
       ======================================================== */
    useEffect(() => {
        let cancelled = false;
        async function loadSubmitter() {
            setLoadingSubmitter(true);
            setSubmitter(null);
            setSubmitterError("");
            try {
                if (!submitterId) {
                    if (!cancelled) {
                        setSubmitterError(
                            "Submitter information is unavailable."
                        );
                    }
                    return;
                }
                const {
                    data,
                    error
                } = await supabase
                    .from("profiles")
                    .select(`
                        id,
                        first_name,
                        last_name,
                        email,
                        phone_number,
                        profile_photo_url,
                        address,
                        role
                    `)
                    .eq("id", submitterId)
                    .maybeSingle();
                if (error) throw error;
                if (!data) {
                    if (!cancelled) {
                        setSubmitterError(
                            "The submitter's profile could not be found."
                        );
                    }
                    return;
                }
                const fullName = [
                    data.first_name,
                    data.last_name
                ]
                    .filter(Boolean)
                    .join(" ")
                    .trim();
                if (!cancelled) {
                    setSubmitter({
                        ...data,
                        full_name:
                            fullName ||
                            (
                                isWalkInReport
                                    ? "Barangay Official"
                                    : "Resident"
                            ),
                        is_official: isWalkInReport
                    });
                }
            } catch (error) {
                console.error(
                    "Report submitter profile error:",
                    error
                );
                if (!cancelled) {
                    setSubmitterError(
                        "Unable to load submitter information."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoadingSubmitter(false);
                }
            }
        }
        loadSubmitter();
        return () => {
            cancelled = true;
        };
    }, [
        supabase,
        report?.id,
        submitterId,
        isWalkInReport
    ]);
    /* =================================================================
       FETCH REPORT ATTACHMENTS
       ================================================================= */
    useEffect(() => {
        let cancelled = false;
        async function loadPhotos() {
            setLoadingPhotos(true);
            setPhotoError("");
            setPhotos([]);
            try {
                if (!report?.id) return;
                const {
                    data,
                    error
                } = await supabase
                    .from("report_attachments")
                    .select("*")
                    .eq(
                        "report_id",
                        report.id
                    );
                if (error) {
                    throw error;
                }
                const attachments =
                    await Promise.all(
                        (data || []).map(
                            async attachment => {
                                const originalUrl =
                                    attachment.file_url;
                                const filePath =
                                    getStoragePath(
                                        originalUrl
                                    );
                                if (!filePath) {
                                    return {
                                        ...attachment,
                                        signedUrl:
                                            /^https?:\/\//i.test(
                                                originalUrl || ""
                                            ) &&
                                            !originalUrl.includes(
                                                "/storage/v1/object/"
                                            )
                                                ? originalUrl
                                                : null
                                    };
                                }
                                const {
                                    data: signedData,
                                    error: signedError
                                } = await supabase.storage
                                    .from("report-attachments")
                                    .createSignedUrl(
                                        filePath,
                                        3600
                                    );
                                if (signedError) {
                                    console.error(
                                        "Signed URL error:",
                                        signedError
                                    );
                                    return {
                                        ...attachment,
                                        signedUrl: null
                                    };
                                }
                                return {
                                    ...attachment,
                                    signedUrl:
                                        signedData?.signedUrl ||
                                        null
                                };
                            }
                        )
                    );
                if (!cancelled) {
                    setPhotos(attachments);
                    if (
                        attachments.length > 0 &&
                        attachments.every(
                            photo => !photo.signedUrl
                        )
                    ) {
                        setPhotoError(
                            "Attachments were found, but their images could not be accessed."
                        );
                    }
                }
            } catch (error) {
                console.error(
                    "Photo loading failed:",
                    error
                );
                if (!cancelled) {
                    setPhotoError(
                        "Unable to load attached photos."
                    );
                    setPhotos([]);
                }
            } finally {
                if (!cancelled) {
                    setLoadingPhotos(false);
                }
            }
        }
        loadPhotos();
        return () => {
            cancelled = true;
        };
    }, [
        supabase,
        report?.id
    ]);
    /* =================================================================
       CHECK SUPER ADMIN APPROVAL STATUS
       Handles:
       - No existing submission
       - Pending resolution
       - Pending rejection
       - Returned resolution
       - Returned rejection
       - Approved submission
       ================================================================= */
    useEffect(() => {
        let cancelled = false;
        async function checkPendingSubmission() {
            setCheckingSubmission(true);
            setPendingSubmission(null);
            setReturnedSubmission(null);
            setSubmissionError("");
            setCurrentOfficialId(null);
            setCurrentOfficialRole(null);
            setActiveAssignment(null);
            try {
                if (!report?.id) return;
                /* ---------------------------------------------
                   Get Current Logged-In Official
                   --------------------------------------------- */
                const {
                    data: { user },
                    error: authError
                } = await supabase.auth.getUser();
                if (authError) {
                    throw authError;
                }
                if (!user) {
                    throw new Error(
                        "Unable to identify the current official."
                    );
                }
                if (cancelled) return;
                setCurrentOfficialId(
                    user.id
                );
                /* ---------------------------------------------
                   Verify User Role
                   --------------------------------------------- */
                const {
                    data: userRole,
                    error: roleError
                } = await supabase
                    .from("user_roles")
                    .select("role")
                    .eq(
                        "user_id",
                        user.id
                    )
                    .maybeSingle();
                if (roleError) {
                    throw roleError;
                }
                if (cancelled) return;
                setCurrentOfficialRole(
                    userRole?.role || null
                );
                /* ---------------------------------------------
                   Get Active Report Assignment
                   --------------------------------------------- */
                const {
                    data: assignment,
                    error: assignmentError
                } = await supabase
                    .from("report_assignments")
                    .select(`
                        id,
                        official_id,
                        assigned_at,
                        unassigned_at
                    `)
                    .eq(
                        "report_id",
                        report.id
                    )
                    .is(
                        "unassigned_at",
                        null
                    )
                    .maybeSingle();
                if (assignmentError) {
                    throw assignmentError;
                }
                if (cancelled) return;
                setActiveAssignment(
                    assignment || null
                );
                if (
                    !assignment ||
                    status !== "in_progress" ||
                    report.archived_at
                ) {
                    return;
                }
                /* ---------------------------------------------
                   Fetch Resolution and Rejection Submissions
                   Do not filter exclusively by pending.
                   Returned submissions must also be retrieved.
                   --------------------------------------------- */
                const [
                    resolutionResult,
                    rejectionResult
                ] = await Promise.all([
                    // Resolution submission
                    supabase
                        .from("report_resolutions")
                        .select(`
                            id,
                            submitted_at,
                            approval_status,
                            review_explanation,
                            reviewed_at,
                            reviewed_by
                        `)
                        .eq(
                            "report_id",
                            report.id
                        )
                        .eq(
                            "submitted_by",
                            assignment.official_id
                        )
                        .gte(
                            "submitted_at",
                            assignment.assigned_at
                        )
                        .order("submitted_at", {
                            ascending: false
                        })
                        .order("id", {
                            ascending: false
                        })
                        .limit(1)
                        .maybeSingle(),
                    // Rejection submission
                    supabase
                        .from("report_rejections")
                        .select(`
                            id,
                            rejected_at,
                            approval_status,
                            review_explanation,
                            reviewed_at,
                            reviewed_by
                        `)
                        .eq(
                            "report_id",
                            report.id
                        )
                        .eq(
                            "rejected_by",
                            assignment.official_id
                        )
                        .gte(
                            "rejected_at",
                            assignment.assigned_at
                        )
                        .order("rejected_at", {
                            ascending: false
                        })
                        .order("id", {
                            ascending: false
                        })
                        .limit(1)
                        .maybeSingle()
                ]);
                if (resolutionResult.error) {
                    throw resolutionResult.error;
                }
                if (rejectionResult.error) {
                    throw rejectionResult.error;
                }
                if (cancelled) return;
                /* ---------------------------------------------
                   Determine Latest Official Submission
                   --------------------------------------------- */
                const resolution =
                    resolutionResult.data;
                const rejection =
                    rejectionResult.data;
                const resolutionTime =
                    getTimestamp(
                        resolution?.submitted_at
                    );
                const rejectionTime =
                    getTimestamp(
                        rejection?.rejected_at
                    );
                let latestSubmission = null;
                let submissionType = null;
                if (
                    rejection &&
                    (
                        !resolution ||
                        rejectionTime > resolutionTime
                    )
                ) {
                    latestSubmission =
                        rejection;
                    submissionType =
                        "rejection";
                } else if (resolution) {
                    latestSubmission =
                        resolution;
                    submissionType =
                        "resolution";
                }
                /* ---------------------------------------------
                   No Existing Submission
                   --------------------------------------------- */
                if (!latestSubmission) {
                    setPendingSubmission(null);
                    setReturnedSubmission(null);
                    return;
                }
                /* ---------------------------------------------
                   Pending Super Admin Approval
                   --------------------------------------------- */
                if (
                    latestSubmission.approval_status ===
                    "pending"
                ) {
                    setPendingSubmission(
                        submissionType
                    );
                    setReturnedSubmission(null);
                    return;
                }
                /* ---------------------------------------------
                   Returned For Revision
                   --------------------------------------------- */
                if (
                    latestSubmission.approval_status ===
                    "rejected"
                ) {
                    /*
                        Check for an older pending submission
                        that might still exist because of
                        previous duplicate submissions.
                    */
                    const [
                        pendingResolutionResult,
                        pendingRejectionResult
                    ] = await Promise.all([
                        supabase
                            .from("report_resolutions")
                            .select("id")
                            .eq("report_id", report.id)
                            .eq(
                                "submitted_by",
                                assignment.official_id
                            )
                            .eq(
                                "approval_status",
                                "pending"
                            )
                            .gte(
                                "submitted_at",
                                assignment.assigned_at
                            )
                            .limit(1)
                            .maybeSingle(),
                        supabase
                            .from("report_rejections")
                            .select("id")
                            .eq("report_id", report.id)
                            .eq(
                                "rejected_by",
                                assignment.official_id
                            )
                            .eq(
                                "approval_status",
                                "pending"
                            )
                            .gte(
                                "rejected_at",
                                assignment.assigned_at
                            )
                            .limit(1)
                            .maybeSingle()
                    ]);
                    if (pendingResolutionResult.error) {
                        throw pendingResolutionResult.error;
                    }
                    if (pendingRejectionResult.error) {
                        throw pendingRejectionResult.error;
                    }
                    if (cancelled) return;
                    if (
                        pendingResolutionResult.data ||
                        pendingRejectionResult.data
                    ) {
                        setSubmissionError(
                            "An older pending submission still exists for this case. The submission records require review before another decision can be submitted."
                        );
                        return;
                    }
                    setPendingSubmission(null);
                    setReturnedSubmission({
                        id:
                            latestSubmission.id,
                        type:
                            submissionType,
                        explanation:
                            latestSubmission.review_explanation ||
                            "No additional feedback provided.",
                        reviewedAt:
                            latestSubmission.reviewed_at,
                        reviewedBy:
                            latestSubmission.reviewed_by
                    });
                    return;
                }
                /* ---------------------------------------------
                   Approved Submission
                   --------------------------------------------- */
                if (
                    latestSubmission.approval_status ===
                    "approved"
                ) {
                    setPendingSubmission(null);
                    setReturnedSubmission(null);
                    setSubmissionError(
                        "This submission has already been approved. Refresh the report to view its final status."
                    );
                    return;
                }
                /* ---------- Unexpected Approval Status ---------- */
                setSubmissionError(
                    "The submission has an unrecognized approval status."
                );
            } catch (error) {
                console.error(
                    "Submission checking error:",
                    error
                );
                if (!cancelled) {
                    setSubmissionError(
                        error?.message ||
                        "Unable to verify the current review status."
                    );
                }
            } finally {
                if (!cancelled) {
                    setCheckingSubmission(false);
                }
            }
        }
        checkPendingSubmission();
        return () => {
            cancelled = true;
        };
    }, [
        supabase,
        report?.id,
        report?.status,
        report?.assigned_official_id,
        report?.archived_at,
        report?.updated_at,
        report?.latest_submission_id,
        report?.submission_approval_status
    ]);
    /* =================================================================
       RESOLUTION SUBMISSION HANDLER
       ================================================================= */
    async function handleResolutionSubmission({
        resolutionDetails,
        attachedFile
    }) {
        if (
            !canSubmitDecision ||
            submittingDecision
        ) {
            throw new Error(
                "This case is not eligible for resolution submission."
            );
        }
        if (!onResolve) {
            throw new Error(
                "Resolution submission handler is unavailable."
            );
        }
        setSubmittingDecision(true);
        try {
            await onResolve(report, {
                resolutionDetails,
                attachedFile
            });
            /*
                Keep the original report status as In Progress.
                A revised resolution creates a new pending
                submission through the Admin Overview.
            */
            setPendingSubmission(
                "resolution"
            );
            setReturnedSubmission(null);
            setShowResolveModal(false);
        } finally {
            setSubmittingDecision(false);
        }
    }
    /* =================================================================
       REJECTION SUBMISSION HANDLER
       ================================================================= */
    async function handleRejectionSubmission(
        rejectionData
    ) {
        if (
            !canSubmitDecision ||
            submittingDecision
        ) {
            throw new Error(
                "This case is not eligible for rejection submission."
            );
        }
        if (!onReject) {
            throw new Error(
                "Rejection submission handler is unavailable."
            );
        }
        setSubmittingDecision(true);
        try {
            await onReject(
                report,
                rejectionData
            );
            /*
                Keep the original report status as In Progress.
                Only the Super Admin can officially finalize
                the report as rejected.
            */
            setPendingSubmission(
                "rejection"
            );
            setReturnedSubmission(null);
            setShowRejectionModal(false);
        } finally {
            setSubmittingDecision(false);
        }
    }
    /* =================================================================
       CLOSE MODAL HANDLER
       ================================================================= */
    function handleClose() {
        if (submittingDecision) return;
        onClose?.();
    }
    useEffect(() => {
        setIsMapOpen(false);
        setShowResolveModal(false);
        setShowRejectionModal(false);
    }, [report?.id]);
    // Print only supported image attachments; leave stored files unchanged.
    function isPrintableImage(fileName, url, fileType) {
        const mime = String(fileType || "").trim().toLowerCase();
        const imageTypes = ["image/jpeg", "image/png", "image/webp"];
        const extension = /\.(?:jpe?g|png|webp)$/i;
        const name = String(fileName || "");
        const path = String(url || "").split(/[?#]/)[0];
        if (mime === "application/pdf" || /\.pdf$/i.test(name) || /\.pdf$/i.test(path)) return false;
        return imageTypes.includes(mime) || extension.test(name) || extension.test(path);
    }
    const printableOriginalPhotos = photos.filter(photo =>
        photo.signedUrl && isPrintableImage(photo.file_name, photo.file_url || photo.signedUrl, photo.file_type)
    );
    const printableOfficialPhotos = (printDecision?.evidence || []).filter(file =>
        file.src && !file.pdf && isPrintableImage(file.fileName, file.src, file.fileType)
    );
    if (!report) return null;
    /* =================================================================
       MAIN JSX
       ================================================================= */
    return (
        <>
            <div
                className="report-details-overlay"
                data-print-allowed={isClosed && !report.archived_at && printDecision?.reportId === report.id && printDecision?.status === status ? "true" : "false"}
                onClick={event => {
                    if (
                        event.target ===
                        event.currentTarget
                    ) {
                        handleClose();
                    }
                }}
            >
                <div className="report-details-modal" role="dialog" aria-modal="true" aria-labelledby="report-details-title">
                    {/* =========================================
                        MODAL HEADER
                        ========================================= */}
                    <div className="report-details-header">
                        <button
                            type="button"
                            className="report-details-back-bttn"
                            onClick={handleClose}
                            disabled={submittingDecision}
                        >
                            <FontAwesomeIcon
                                icon={faArrowLeft}
                            />
                        </button>
                        <div>
                            <h2 id="report-details-title">
                                {report.report_type ===
                                "disaster_report"
                                    ? "Disaster Report Details"
                                    : "Complaint Details"}
                            </h2>
                            <p>
                                View detailed information
                                about this report.
                            </p>
                            <button type="button" className="admin-print-button" onClick={handlePrintReport} disabled={!canPrint}>
                                {printing ? "Preparing report..." : "Print / Save as PDF"}
                            </button>
                            {!isClosed ? <p className="admin-print-notice">Printing is available only after the report has been finalized.</p> : printError ? <p className="admin-print-notice" role="alert">{printError}</p> : !canPrint && !printing ? <p className="admin-print-notice">Verifying final approval and loading report details...</p> : null}
                        </div>
                    </div>
                    {/* =========================================
                        MAIN MODAL CONTENT
                        ========================================= */}
                    <div className="report-details-content">
                        {/* =====================================
                            LEFT SECTION
                            ===================================== */}
                        <section className="report-details-left">
                            {/* =================================
                                ASSIGNMENT BANNER
                                ================================= */}
                            <div className="report-assignment-banner">
                                <div>
                                    {/* Show check icon only when assigned */}
                                    {isAssigned && (
                                        <FontAwesomeIcon
                                            icon={faCheckCircle}
                                        />
                                    )}
                                    <span>
                                        {isAssigned
                                            ? `Assigned to ${
                                                report.assigned_official ||
                                                (
                                                    isAssignedToCurrentOfficial
                                                        ? "you"
                                                        : "a barangay official"
                                                )
                                            }.`
                                            : "This case is currently unassigned."}
                                    </span>
                                </div>
                                {/* Assignment Actions */}
                                {!readOnly && !isClosed &&
                                    !report.archived_at && (
                                    isAssigned ? (
                                        <button
                                            type="button"
                                            className="withdraw-case-bttn"
                                            disabled={!canWithdraw}
                                            onClick={() => {
                                                if (canWithdraw) {
                                                    onWithdraw?.(
                                                        report
                                                    );
                                                }
                                            }}
                                            title={
                                                pendingSubmission
                                                    ? "Cannot withdraw while awaiting Super Admin approval."
                                                    : !isAssignedToCurrentOfficial
                                                        ? "Only the assigned official can withdraw this case."
                                                        : "Withdraw assignment"
                                            }
                                        >
                                            Withdraw
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            className="accept-case-bttn"
                                            disabled={!canAccept}
                                            onClick={() => {
                                                if (canAccept) {
                                                    onAccept?.(
                                                        report
                                                    );
                                                }
                                            }}
                                        >
                                            Accept Case
                                        </button>
                                    )
                                )}
                            </div>
                            {/* =================================
                                BASIC REPORT INFORMATION
                                ================================= */}
                            <div className="report-details-section">
                                <div className="report-details-section-title">
                                    <FontAwesomeIcon
                                        icon={faFileLines}
                                    />
                                    <h3>
                                        Basic Information
                                    </h3>
                                </div>
                                <div className="report-basic-information">
                                    {/* First Information Column */}
                                    <div className="report-information-column">
                                        {/* Report ID */}
                                        <div className="report-information-item">
                                            <label>
                                                {isDisasterReport ? "Report ID" : "Complaint ID"}
                                            </label>
                                            <p>
                                                {report.report_number ||
                                                    report.id}
                                            </p>
                                        </div>
                                        {/* Title */}
                                        <div className="report-information-item">
                                            <label>
                                                Title
                                            </label>
                                            <p>
                                                {report.title ||
                                                    "Not provided"}
                                            </p>
                                        </div>
                                        {/* Report Type */}
                                        <div className="report-information-item">
                                            <label>
                                                Type
                                            </label>
                                            <p>
                                                {report.report_type ===
                                                "disaster_report"
                                                    ? "Disaster Report"
                                                    : "Community Complaint"}
                                            </p>
                                        </div>
                                        {/* Category */}
                                        <div className="report-information-item">
                                            <label>
                                                Category
                                            </label>
                                            <p>
                                                {report.category ||
                                                    "Not provided"}
                                            </p>
                                        </div>
                                        {/* Submission Method */}
                                        <div className="report-information-item">
                                            <label>
                                                Submission Method
                                            </label>
                                            <p>
                                                {isWalkInReport
                                                    ? "Walk-in / Official Encoded"
                                                    : "Online Submission"}
                                            </p>
                                        </div>
                                        {/* Description */}
                                        <div className="report-information-item">
                                            <label>
                                                Description
                                            </label>
                                            <p>
                                                {report.description ||
                                                    "Not provided"}
                                            </p>
                                        </div>
                                    </div>
                                    {/* Second Information Column */}
                                    <div className="report-information-column">
                                        {/* Status */}
                                        <div className="report-information-item">
                                            <label>Status</label>
                                            <span
                                                className={`report-status status-pill status-${status} ${
                                                    statusClasses[status] ||
                                                    ""
                                                }`}
                                            >
                                                <FontAwesomeIcon
                                                    icon={
                                                        statusIcons[status] ||
                                                        faCircleInfo
                                                    }
                                                />
                                                {statusLabels[status] ||
                                                    report.status ||
                                                    "Unknown"}
                                            </span>
                                        </div>
                                        {/* Automatic Priority */}
                                        <div className="report-information-item">
                                            <label>Priority</label>
                                            <ReportPriority
                                                category={report.category}
                                                priority={report.priority}
                                            />
                                        </div>
                                        {/* Incident Date */}
                                        <div className="report-information-item">
                                            <label>
                                                Incident Date & Time
                                            </label>
                                            <p>
                                                {formatDateTime(
                                                    report.incident_datetime
                                                )}
                                            </p>
                                        </div>
                                        {/* Location */}
                                        <div className="report-information-item">
                                            <label>
                                                Location
                                            </label>
                                            <p>
                                                {report.location ||
                                                    "Not provided"}
                                            </p>
                                        </div>
                                        {/* Date Submitted */}
                                        <div className="report-information-item">
                                            <label>
                                                Date Submitted
                                            </label>
                                            <p>
                                                {formatDate(
                                                    report.created_at
                                                )}
                                            </p>
                                        </div>
                                        {/* Last Updated */}
                                        <div className="report-information-item">
                                            <label>
                                                Last Updated
                                            </label>
                                            <p>
                                                {formatDate(
                                                    report.updated_at
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                {/* =============================
                                    RETURNED SUBMISSION FEEDBACK
                                    ============================= */}
                                {!isClosed &&
                                    !checkingSubmission &&
                                    !submissionError &&
                                    !pendingSubmission &&
                                    returnedSubmission &&
                                    isAssignedToCurrentOfficial && (
                                    <div className="report-returned-review">
                                        {/* Returned Review Header */}
                                        <div className="report-returned-review-header">
                                            <FontAwesomeIcon
                                                icon={
                                                    faTriangleExclamation
                                                }
                                            />
                                            <strong>
                                                Returned for Revision
                                            </strong>
                                        </div>
                                        {/* Returned Review Content */}
                                        <div className="report-returned-review-content">
                                            <p>
                                                The Super Admin has returned
                                                your submission for further
                                                review and correction.
                                            </p>
                                            {/* Previous Submission Type */}
                                            <div className="report-returned-review-type">
                                                <strong>
                                                    Previous Submission:
                                                </strong>
                                                <p>
                                                    {returnedSubmission.type ===
                                                    "resolution"
                                                        ? "Resolution Submission"
                                                        : "Rejection Request"}
                                                </p>
                                            </div>
                                            {/* Super Admin Feedback */}
                                            <div className="report-returned-review-feedback">
                                                <strong>
                                                    Super Admin Feedback
                                                </strong>
                                                <p>
                                                    {returnedSubmission.explanation}
                                                </p>
                                            </div>
                                            {/* Date Returned */}
                                            {returnedSubmission.reviewedAt && (
                                                <div className="report-returned-review-date">
                                                    <strong>
                                                        Date Returned:
                                                    </strong>
                                                    <p>
                                                        {formatDateTime(
                                                            returnedSubmission.reviewedAt
                                                        )}
                                                    </p>
                                                </div>
                                            )}
                                            <p>
                                                Review the feedback and
                                                submit a revised resolution
                                                or rejection request.
                                            </p>
                                            <p>
                                                The report will remain
                                                In Progress until the revised
                                                submission is approved.
                                            </p>
                                        </div>
                                    </div>
                                )}
                                {/* =============================
                                    REPORT DECISION ACTIONS
                                    ============================= */}
                                {!isClosed &&
                                    !report.archived_at &&
                                    isAssigned && (
                                    <div className="report-details-actions">
                                        {/* Checking Submission */}
                                        {checkingSubmission ? (
                                            <p>
                                                Checking submission status...
                                            </p>
                                        /* Submission Error */
                                        ) : submissionError ? (
                                            <p role="alert">
                                                {submissionError}
                                            </p>
                                        /* Awaiting Super Admin Approval */
                                        ) : pendingSubmission ? (
                                            <div className="report-awaiting-review">
                                                <FontAwesomeIcon
                                                    icon={faClock}
                                                />
                                                <div>
                                                    <strong>
                                                        Awaiting Super Admin Approval
                                                    </strong>
                                                    <p>
                                                        {pendingSubmission ===
                                                        "resolution"
                                                            ? "The resolution has been submitted for review. The report will remain In Progress until approved by the Super Admin."
                                                            : "The rejection request has been submitted for review. The report will remain In Progress until approved by the Super Admin."}
                                                    </p>
                                                </div>
                                            </div>
                                        /* Eligible Resolve and Reject Actions */
                                        ) : canSubmitDecision ? (
                                            <>
                                                {/* Resolve Case */}
                                                <button
                                                    type="button"
                                                    className="resolve-case-bttn"
                                                    disabled={
                                                        submittingDecision
                                                    }
                                                    onClick={() => {
                                                        setShowResolveModal(
                                                            true
                                                        );
                                                    }}
                                                >
                                                    Resolve Case
                                                </button>
                                                {/* Reject Case */}
                                                <button
                                                    type="button"
                                                    className="reject-case-bttn"
                                                    disabled={
                                                        submittingDecision
                                                    }
                                                    onClick={() => {
                                                        setShowRejectionModal(
                                                            true
                                                        );
                                                    }}
                                                >
                                                    Reject Case
                                                </button>
                                            </>
                                        /* Assigned to Another Official */
                                        ) : !readOnly && !isAssignedToCurrentOfficial ? (
                                            <p>
                                                Only the assigned barangay
                                                official can submit a
                                                resolution or rejection request.
                                            </p>
                                        /* Unauthorized User Role */
                                        ) : !readOnly && !isBarangayOfficial ? (
                                            <p>
                                                Only authorized Barangay
                                                Officials can submit
                                                report decisions.
                                            </p>
                                        ) : null}
                                    </div>
                                )}
                            </div>
                            {/* =================================
                                ATTACHED PHOTOS
                                ================================= */}
                            <div className="report-details-section">
                                <div className="report-details-section-title">
                                    <FontAwesomeIcon
                                        icon={faImages}
                                    />
                                    <h3>
                                        Attached Photos
                                    </h3>
                                </div>
                                <div className="report-attached-photos">
                                    {loadingPhotos ? (
                                        <p className="no-attached-photos">
                                            Loading attached photos...
                                        </p>
                                    ) : photoError ? (
                                        <p className="no-attached-photos">
                                            {photoError}
                                        </p>
                                    ) : photos.length > 0 ? (
                                        photos.map(photo => (
                                            <div
                                                className="report-photo-item"
                                                key={photo.id}
                                            >
                                                {photo.signedUrl ? (
                                                    photo.file_type ===
                                                    "application/pdf" ||
                                                    /\.pdf$/i.test(
                                                        photo.file_name || ""
                                                    )
                                                        ? (
                                                            <a
                                                                href={
                                                                    photo.signedUrl
                                                                }
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                            >
                                                                {photo.file_name ||
                                                                    "View attached document"}
                                                            </a>
                                                        ) : (
                                                            <ReportPhoto
                                                                gallery={photos.filter(item => item.signedUrl && item.file_type !== "application/pdf" && !/\.pdf$/i.test(item.file_name || "")).map(item => ({ src: item.signedUrl, alt: item.file_name || "Attached evidence" }))}
                                                                src={
                                                                    photo.signedUrl
                                                                }
                                                                alt={
                                                                    photo.file_name ||
                                                                    "Attached evidence"
                                                                }
                                                                loading="lazy"
                                                                onError={event => {
                                                                    console.error(
                                                                        "Image failed to load:",
                                                                        photo.file_name
                                                                    );
                                                                    event.currentTarget.alt =
                                                                        "Unable to load image";
                                                                }}
                                                            />
                                                        )
                                                ) : (
                                                    <p>
                                                        Unable to load attachment.
                                                    </p>
                                                )}
                                            </div>
                                        ))
                                    ) : (
                                        <p className="no-attached-photos">
                                            No attached photos available.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </section>
                        {/* =====================================
                            RIGHT SECTION
                            ===================================== */}
                        <section className="report-details-right">
                            {/* =================================
                                REPORT LOCATION
                                ================================= */}
                            <div className="report-details-section">
                                <div className="report-details-section-title">
                                    <FontAwesomeIcon
                                        icon={faLocationDot}
                                    />
                                    <h3>
                                        Location
                                    </h3>
                                </div>
                                <section className="report-location-section">
                                    <h3>
                                        📍 Report Location
                                    </h3>
                                    <div
                                        className="report-map-preview admin-map-preview"
                                        onClick={() => {
                                            if (hasCoordinates) {
                                                setIsMapOpen(true);
                                            }
                                        }}
                                    >
                                        {hasCoordinates ? (
                                            <MapPreviewWrapper
                                                latitude={
                                                    Number(
                                                        report.latitude
                                                    )
                                                }
                                                longitude={
                                                    Number(
                                                        report.longitude
                                                    )
                                                }
                                            />
                                        ) : (
                                            <div className="report-map-placeholder">
                                                <FontAwesomeIcon
                                                    icon={faLocationDot}
                                                />
                                                <p>
                                                    No pinned coordinates available.
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                    {/* Selected Coordinates */}
                                    {hasCoordinates && (
                                        <p className="Complaint-map-selected">
                                            <span>
                                                Location recorded
                                            </span>
                                            <span>
                                                {report.latitude},{" "}
                                                {report.longitude}
                                            </span>
                                        </p>
                                    )}
                                </section>
                                <p>
                                    {report.location ||
                                        "Location not provided"}
                                </p>
                            </div>
                            {/* ================================
                                SUBMITTED BY
                                Displays the registered resident
                                or official who encoded the case.
                                ================================ */}
                            <div className="report-details-section">
                                <div className="report-details-section-title">
                                    <FontAwesomeIcon
                                        icon={
                                            isWalkInReport
                                                ? faUserTie
                                                : faUser
                                        }
                                    />
                                    <h3>Submitted By</h3>
                                </div>
                                <div className="report-submitted-by">
                                    {/* Profile Picture */}
                                    <img
                                        src={
                                            submitter?.profile_photo_url ||
                                            "/images/default_profile.jpg"
                                        }
                                        alt={
                                            isWalkInReport
                                                ? "Official Profile"
                                                : "Resident Profile"
                                        }
                                        className="report-submitter-avatar"
                                        onError={event => {
                                            if (
                                                !event.currentTarget.src.endsWith(
                                                    "/images/default_profile.jpg"
                                                )
                                            ) {
                                                event.currentTarget.src =
                                                    "/images/default_profile.jpg";
                                            }
                                        }}
                                    />
                                    {/* Submitter Information */}
                                    <div className="report-submitter-information">
                                        {/* Full Name */}
                                        <h4>
                                            {loadingSubmitter
                                                ? "Loading submitter..."
                                                : submitter?.full_name ||
                                                    (
                                                        isWalkInReport
                                                            ? "Official unavailable"
                                                            : "Resident unavailable"
                                                    )
                                            }
                                        </h4>
                                        {/* Submitter Role */}
                                        <span
                                            className={`report-submitter-role ${
                                                isWalkInReport
                                                    ? "official-role"
                                                    : "resident-role"
                                            }`}
                                        >
                                            <FontAwesomeIcon
                                                icon={
                                                    isWalkInReport
                                                        ? faUserTie
                                                        : faUser
                                                }
                                            />
                                            {isWalkInReport
                                                ? "Barangay Official"
                                                : "Registered Resident"}
                                        </span>
                                        {/* Phone Number */}
                                        {!loadingSubmitter && (
                                            <>
                                                <p>
                                                    {submitter?.phone_number ||
                                                        "No phone number"}
                                                </p>
                                                {/* Email */}
                                                <p>
                                                    {submitter?.email ||
                                                        "No email"}
                                                </p>
                                            </>
                                        )}
                                        {/* Profile Loading Error */}
                                        {submitterError && (
                                            <p className="report-submitter-error">
                                                {submitterError}
                                            </p>
                                        )}
                                    </div>
                                    {/* ========================
                                        VIEW PROFILE
                                        Only for online resident
                                        submissions.
                                        ======================== */}
                                    {!isWalkInReport && (
                                        <button
                                            type="button"
                                            className="report-view-profile-bttn"
                                            onClick={() =>
                                                onViewProfile?.(submitter)
                                            }
                                            disabled={
                                                loadingSubmitter ||
                                                !submitter?.id ||
                                                !onViewProfile
                                            }
                                        >
                                            <FontAwesomeIcon
                                                icon={faEye}
                                            />
                                            View Profile
                                        </button>
                                    )}
                                    {/* ========================
                                        SUBMISSION SOURCE
                                        ======================== */}
                                    <div
                                        className={`report-submission-source ${
                                            isWalkInReport
                                                ? "submission-walk-in"
                                                : "submission-online"
                                        }`}
                                    >
                                        <FontAwesomeIcon
                                            icon={
                                                isWalkInReport
                                                    ? faBuilding
                                                    : faMobileScreen
                                            }
                                        />
                                        <span>
                                            {isWalkInReport
                                                ? "OFFICIAL SUBMISSION"
                                                : "ONLINE SUBMISSION"}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            {/* ================================
                                REPORTED BY
                                Only visible for walk-in reports.
                                ================================ */}
                            {isWalkInReport && (
                                <div className="report-details-section">
                                    <div className="report-details-section-title">
                                        <FontAwesomeIcon
                                            icon={faUsers}
                                        />
                                        <h3>Reported By</h3>
                                    </div>
                                    <div className="report-walk-in-resident">
                                        {/* Resident Name */}
                                        <div className="report-walk-in-header">
                                            <div className="report-walk-in-avatar">
                                                <FontAwesomeIcon
                                                    icon={faUser}
                                                />
                                            </div>
                                            <div className="report-walk-in-name">
                                                <h4>
                                                    {report.walk_in_resident_name ||
                                                        "Walk-in Resident"}
                                                </h4>
                                                <span>
                                                    Walk-in Resident
                                                </span>
                                            </div>
                                        </div>
                                        {/* Contact Number */}
                                        <div className="report-walk-in-field">
                                            <FontAwesomeIcon
                                                icon={faPhone}
                                            />
                                            <div>
                                                <label>
                                                    Contact Number
                                                </label>
                                                <p>
                                                    {report.walk_in_resident_phone ||
                                                        "Not provided"}
                                                </p>
                                            </div>
                                        </div>
                                        {/* Resident Address */}
                                        <div className="report-walk-in-field">
                                            <FontAwesomeIcon
                                                icon={faLocationDot}
                                            />
                                            <div>
                                                <label>
                                                    Address
                                                </label>
                                                <p>
                                                    {report.walk_in_resident_address ||
                                                        "Not provided"}
                                                </p>
                                            </div>
                                        </div>
                                        {/* Walk-in Information */}
                                        <div className="report-walk-in-note">
                                            <FontAwesomeIcon
                                                icon={faCircleInfo}
                                            />
                                            <p>
                                                This report was submitted
                                                on behalf of a resident
                                                through a barangay official.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </section>
                    </div>

                </div>
            </div>
            {/* Standalone print document: never print the interactive modal. */}
            {isClosed && !report.archived_at && printDecision?.reportId === report.id && printDecision.status === status && !loadingPhotos && !loadingSubmitter && createPortal(
                <article className="official-print-document">
                    <header className="official-print-letterhead">
                        <img src="/Tugon'tAgapayLogo_admin.svg" alt="Tugon't Agapay logo" />
                        <div>
                            <p>Republic of the Philippines</p>
                            <p>Municipality of Silang, Cavite</p>
                            <h2>Barangay Sabutan</h2>
                            <p>Tugon&apos;t Agapay</p>
                        </div>
                    </header>
                    <h1>{isDisasterReport ? "Disaster Report" : "Community Complaint Report"}</h1>
                    <div className="official-print-meta">
                        <span>Report No. #{report.report_number ?? "Not assigned"}</span>
                        <strong className={`official-print-status ${status}`}>{statusLabels[status]}</strong>
                    </div>
                    <p className="official-print-classification">{status === "resolved" ? "Final Resolution Report" : "Final Rejection Report"}</p>
                    <section>
                        <h2>I. Resident Information</h2>
                        <div className="official-print-fields">
                            <div><label>Resident Name</label><p>{(isWalkInReport ? report.walk_in_resident_name : submitter?.full_name) || "Not provided"}</p></div>
                            <div><label>Submission Source</label><p>{isWalkInReport ? "Walk-in Submission" : "Online Submission"}</p></div>
                            <div><label>Contact Number</label><p>{(isWalkInReport ? report.walk_in_resident_phone : submitter?.phone_number) || "Not provided"}</p></div>
                            <div><label>Address</label><p>{(isWalkInReport ? report.walk_in_resident_address : submitter?.address) || "Not provided"}</p></div>
                            {isWalkInReport && <div><label>Encoded By</label><p>{submitter?.full_name || "Name unavailable"}</p></div>}
                        </div>
                        {submitterError && <p>{submitterError}</p>}
                    </section>
                    <section>
                        <h2>II. Report Information</h2>
                        <div className="official-print-fields">
                            <div><label>Report Title</label><p>{report.title || "Not provided"}</p></div>
                            <div><label>Priority</label><p>{({urgent: "Urgent", attention_needed: "Attention Needed", non_urgent: "Non-Urgent"})[report.priority] || "Not provided"}</p></div>
                            <div><label>Category</label><p>{report.category || "Not provided"}</p></div>
                            <div><label>Incident Date &amp; Time</label><p>{formatDateTime(report.incident_datetime)}</p></div>
                            <div><label>Location</label><p>{report.location || "Not provided"}</p></div>
                            <div><label>Date Submitted</label><p>{formatDateTime(report.created_at)}</p></div>
                        </div>
                        <div className="official-print-block"><label>Description</label><p>{report.description || "Not provided"}</p></div>
                        {printableOriginalPhotos.length > 0 && (
                            <>
                                <h3>Original Attached Evidence</h3>
                                <div className="official-print-evidence">
                                    {printableOriginalPhotos.map((photo, index) => (
                                        <figure key={photo.id || index}>
                                            <img src={photo.signedUrl} alt={photo.file_name || `Attachment ${index + 1}`} />
                                            <figcaption>{photo.file_name || `Attachment ${index + 1}`}</figcaption>
                                        </figure>
                                    ))}
                                </div>
                            </>
                        )}
                    </section>
                    <section>
                        <h2>III. Case Assignment</h2>
                        <div className="official-print-fields">
                            <div><label>Assigned Barangay Official</label><p>{typeof report.assigned_official === "string" && report.assigned_official ? report.assigned_official : "Not available in report record"}</p></div>
                            <div><label>Decision Submitted By</label><p>{printDecision.officialName}</p></div>
                        </div>
                    </section>
                    <section>
                        <h2>IV. Approved {status === "resolved" ? "Resolution" : "Rejection"}</h2>
                        <div className="official-print-fields">
                            <div><label>Final Decision</label><p>{statusLabels[status]}</p></div>
                            <div><label>Submitted On</label><p>{formatDateTime(printDecision.decision.submitted_at || printDecision.decision.rejected_at)}</p></div>
                        </div>
                        {status === "resolved" ? <div className="official-print-block"><label>Action Taken</label><p>{printDecision.decision.resolution_details || "Not provided"}</p></div> : <>
                            <div className="official-print-block"><label>Rejection Reason</label><p>{String(printDecision.decision.rejection_reason || "Not provided").replace(/_/g, " ")}</p></div>
                            <div className="official-print-block"><label>Additional Details</label><p>{printDecision.decision.additional_details || "Not provided"}</p></div>
                        </>}
                        {printableOfficialPhotos.length > 0 && (
                            <>
                                <h3>Official Supporting Evidence</h3>
                                <div className="official-print-evidence">
                                    {printableOfficialPhotos.map((file, index) => (
                                        <figure key={index}>
                                            <img src={file.src} alt={file.fileName} />
                                            <figcaption>{file.fileName}</figcaption>
                                        </figure>
                                    ))}
                                </div>
                            </>
                        )}
                    </section>
                    <section>
                        <h2>V. Final Approval</h2>
                        <div className="official-print-fields">
                            <div><label>Review Status</label><p>Approved</p></div>
                            <div><label>Approval Date</label><p>{formatDateTime(printDecision.decision.reviewed_at)}</p></div>
                            <div><label>Approved By</label><p>{printDecision.reviewerName}</p></div>
                        </div>
                        {printDecision.decision.review_explanation && <div className="official-print-block"><label>Review Notes</label><p>{printDecision.decision.review_explanation}</p></div>}
                    </section>
                    <footer className="official-print-footer">
                        <p>This document records the finalized decision following formal review and approval.</p>
                        <div className="official-print-signatures">
                            <div><strong>{printDecision.officialName}</strong><span>Prepared by / Signature</span></div>
                            <div><strong>{printDecision.reviewerName}</strong><span>Approved by / Signature</span></div>
                        </div>
                        <p>Generated: {formatDateTime(new Date())}</p>
                        <p>System-generated document | Tugon&apos;t Agapay</p>
                    </footer>
                </article>, document.body
            )}
            {/* =============================================
                READ-ONLY MAP MODAL
                ============================================= */}
            {isMapOpen && hasCoordinates && (
                <MapModal
                    isOpen={isMapOpen}
                    onClose={() =>
                        setIsMapOpen(false)
                    }
                    latitude={
                        Number(report.latitude)
                    }
                    longitude={
                        Number(report.longitude)
                    }
                    readOnly={true}
                />
            )}
            {/* =============================================
                RESOLUTION SUBMISSION MODAL
                ============================================= */}
            <ResolveSubmissionModal
                isOpen={
                    showResolveModal &&
                    canSubmitDecision
                }
                onClose={() => {
                    if (!submittingDecision) {
                        setShowResolveModal(false);
                    }
                }}
                onSubmit={
                    handleResolutionSubmission
                }
                loading={
                    submittingDecision
                }
            />
            {/* =============================================
                REJECTION SUBMISSION MODAL
                ============================================= */}
            <RejectionRequest
                isOpen={
                    showRejectionModal &&
                    canSubmitDecision
                }
                onClose={() => {
                    if (!submittingDecision) {
                        setShowRejectionModal(false);
                    }
                }}
                onSubmit={
                    handleRejectionSubmission
                }
                loading={
                    submittingDecision
                }
            />
        </>
    );
}
