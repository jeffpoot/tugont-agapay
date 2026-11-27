
"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

import MapModal from "@/components/map/page";
import MapPreviewWrapper from "@/components/map/MapPreviewWrapper";

import ResolveSubmissionModal from "@/components/modals/Admin/ResolveSubmissionModal/page";
import RejectionRequest from "@/components/modals/Admin/RejectionRequest/page";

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
    faCircleXmark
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

const priorityLabels = {
    urgent: "Urgent",
    attention_needed: "Attention Needed",
    non_urgent: "Non-Urgent"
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
    onViewProfile
}) {

    const supabase = useMemo(
        () => createClient(),
        []
    );


    /* =================================================================
       RESIDENT INFORMATION STATES
       ================================================================= */

    const [resident, setResident] =
        useState(null);

    const [loadingResident, setLoadingResident] =
        useState(true);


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

    const isAssigned = Boolean(

        activeAssignment?.official_id ||

        report?.assigned_official_id ||

        report?.assigned_official ||

        report?.is_assigned

    );


    const isClosed = [
        "resolved",
        "rejected"
    ].includes(report?.status);


    const isBarangayOfficial =
        currentOfficialRole === "barangay_official";


    const isAssignedToCurrentOfficial =

        Boolean(currentOfficialId) &&

        activeAssignment?.official_id === currentOfficialId;


    /* ---------- Resolve and Reject Conditions ---------- */

    const canSubmitDecision =

        isAssigned &&

        isAssignedToCurrentOfficial &&

        isBarangayOfficial &&

        !isClosed &&

        !report?.archived_at &&

        report?.status === "in_progress" &&

        !checkingSubmission &&

        !pendingSubmission &&

        !submissionError;


    /* ---------- Withdraw Conditions ---------- */

    const canWithdraw =

        isAssigned &&

        isAssignedToCurrentOfficial &&

        isBarangayOfficial &&

        !isClosed &&

        !report?.archived_at &&

        report?.status === "in_progress" &&

        !checkingSubmission &&

        !pendingSubmission &&

        !submissionError &&

        !submittingDecision;


    /* ---------- Accept Conditions ---------- */

    const canAccept =

        !isAssigned &&

        !isClosed &&

        !report?.archived_at &&

        report?.status === "pending" &&

        Boolean(currentOfficialId) &&

        isBarangayOfficial &&

        !checkingSubmission &&

        !submissionError &&

        !submittingDecision;


    /* ---------- Map Conditions ---------- */

    const hasCoordinates =

        isValidCoordinate(
            report?.latitude
        ) &&

        isValidCoordinate(
            report?.longitude
        );


    /* =================================================================
       FETCH RESIDENT INFORMATION
       ================================================================= */

    useEffect(() => {

        let cancelled = false;


        async function loadResident() {

            setLoadingResident(true);

            setResident(null);


            try {

                if (!report?.resident_id) return;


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
                        address,
                        profile_photo_url,
                        role
                    `)
                    .eq(
                        "id",
                        report.resident_id
                    )
                    .maybeSingle();


                if (error) {

                    throw error;

                }


                if (!cancelled && data) {

                    const fullName = [

                        data.first_name,

                        data.last_name

                    ]

                        .filter(Boolean)

                        .join(" ")

                        .trim();


                    setResident({

                        ...data,

                        full_name:
                            fullName || "Resident"

                    });

                }

            } catch (error) {

                console.error(
                    "Resident profile error:",
                    error
                );

            } finally {

                if (!cancelled) {

                    setLoadingResident(false);

                }

            }

        }


        loadResident();


        return () => {

            cancelled = true;

        };

    }, [
        supabase,
        report?.resident_id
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

                    report.status !== "in_progress" ||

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


    if (!report) return null;


    /* =================================================================
       MAIN JSX
       ================================================================= */

    return (

        <>

            <div
                className="report-details-overlay"
                onClick={event => {

                    if (

                        event.target ===
                        event.currentTarget

                    ) {

                        handleClose();

                    }

                }}
            >

                <div className="report-details-modal">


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

                            <h2>

                                {report.report_type ===
                                "disaster_report"

                                    ? "Disaster Report Details"

                                    : "Complaint Details"}

                            </h2>

                            <p>

                                View detailed information
                                about this report.

                            </p>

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

                                {!isClosed &&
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
                                                Complaint ID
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

                                            <label>
                                                Status
                                            </label>

                                            <span
                                                className={`report-status status-${report.status}`}
                                            >

                                                <FontAwesomeIcon
                                                    icon={
                                                        statusIcons[
                                                            report.status
                                                        ] ||
                                                        faCircleInfo
                                                    }
                                                />

                                                {statusLabels[
                                                    report.status
                                                ] ||
                                                    report.status}

                                            </span>

                                        </div>


                                        {/* Priority */}

                                        <div className="report-information-item">

                                            <label>
                                                Priority
                                            </label>

                                            <span
                                                className={`report-priority priority-${report.priority}`}
                                            >

                                                <FontAwesomeIcon
                                                    icon={

                                                        report.priority ===
                                                        "urgent" ||

                                                        report.priority ===
                                                        "attention_needed"

                                                            ? faTriangleExclamation

                                                            : faCircleInfo

                                                    }
                                                />

                                                {priorityLabels[
                                                    report.priority
                                                ] ||
                                                    report.priority}

                                            </span>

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

                                        ) : !isAssignedToCurrentOfficial ? (

                                            <p>

                                                Only the assigned barangay
                                                official can submit a
                                                resolution or rejection request.

                                            </p>


                                        /* Unauthorized User Role */

                                        ) : !isBarangayOfficial ? (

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

                                                            <img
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


                            {/* =================================
                                RESIDENT INFORMATION
                                ================================= */}

                            <div className="report-details-section">

                                <div className="report-details-section-title">

                                    <FontAwesomeIcon
                                        icon={faUser}
                                    />

                                    <h3>

                                        Submitted By

                                    </h3>

                                </div>


                                <div className="report-submitted-by">


                                    {/* Resident Profile Picture */}

                                    <img
                                        src={
                                            resident?.profile_photo_url ||
                                            "/images/default_profile.jpg"
                                        }
                                        alt="Resident Profile"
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


                                    {/* Resident Contact Information */}

                                    <div className="report-submitter-information">

                                        <h4>

                                            {loadingResident

                                                ? "Loading resident..."

                                                : resident?.full_name ||
                                                  "Resident"}

                                        </h4>

                                        <p>

                                            {resident?.phone_number ||
                                                "No phone number"}

                                        </p>

                                        <p>

                                            {resident?.email ||
                                                "No email"}

                                        </p>

                                    </div>


                                    {/* View Resident Profile */}

                                    <button
                                        type="button"
                                        className="report-view-profile-bttn"
                                        onClick={() =>

                                            onViewProfile?.(

                                                resident || {

                                                    id:
                                                        report.resident_id

                                                }

                                            )

                                        }
                                    >

                                        <FontAwesomeIcon
                                            icon={faEye}
                                        />

                                        View Profile

                                    </button>

                                </div>

                            </div>

                        </section>

                    </div>

                </div>

            </div>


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
