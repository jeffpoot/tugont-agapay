
"use client";

import { useEffect, useMemo, useState } from "react";
import ReportPhoto from "@/components/reports/ReportPhoto/page";
import { createClient } from "@/lib/supabase/client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faXmark,
    faCalendarDays,
    faLocationDot,
    faPhone,
    faUser,
    faFileLines,
    faFilePdf,
    faClock,
    faCircleExclamation,
    faTriangleExclamation,
    faCircleInfo,
    faSpinner,
    faCircleCheck,
    faCircleXmark
} from "@fortawesome/free-solid-svg-icons";


/* =====================================================================
   CONSTANTS
   ===================================================================== */

const DEFAULT_PROFILE = "/images/default_profile.jpg";

const STATUS_LABELS = {
    pending: "Pending",
    in_progress: "In Progress",
    resolved: "Resolved",
    rejected: "Rejected"
};

const STATUS_ICONS = {
    pending: faClock,
    in_progress: faSpinner,
    resolved: faCircleCheck,
    rejected: faCircleXmark
};

const PRIORITY_LABELS = {
    urgent: "Urgent",
    attention_needed: "Attention Needed",
    non_urgent: "Non-Urgent"
};

const PRIORITY_ICONS = {
    urgent: faTriangleExclamation,
    attention_needed: faCircleExclamation,
    non_urgent: faCircleInfo
};

const TYPE_LABELS = {
    community_complaint: "Community Complaint",
    disaster_report: "Disaster Report"
};

const REJECTION_REASON_LABELS = {
    duplicate:
        "Duplicate or previously reported complaint",

    insufficient_information:
        "Insufficient information provided",

    outside_jurisdiction:
        "Complaint is outside the barangay's jurisdiction",

    could_not_verify:
        "Report could not be verified",

    does_not_meet_requirements:
        "Complaint does not meet the requirements for processing",

    already_resolved:
        "Issue has already been resolved",

    invalid_or_inappropriate:
        "Invalid or inappropriate report",

    other:
        "Other Reason"
};

const APPROVAL_STATUS_LABELS = {
    pending: "Awaiting Super Admin Approval",
    approved: "Approved",
    rejected: "Returned for Revision"
};


/* =====================================================================
   HELPER FUNCTIONS
   ===================================================================== */

function formatDate(value, includeTime = false) {

    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    const options = {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "Asia/Manila"
    };

    if (includeTime) {

        options.hour = "numeric";
        options.minute = "2-digit";
        options.hour12 = true;

    }

    return date.toLocaleString("en-PH", options);
}


function getFullName(profile) {

    if (!profile) return "";

    return [
        profile.first_name,
        profile.last_name
    ]
        .filter(Boolean)
        .join(" ")
        .trim();
}


function getTimestamp(value) {

    if (!value) return 0;

    const timestamp = new Date(value).getTime();

    return Number.isFinite(timestamp)
        ? timestamp
        : 0;
}


function getRejectionReason(reason) {

    return (
        REJECTION_REASON_LABELS[reason] ||
        reason ||
        "No reason provided."
    );
}


/* ---------- Extract Supabase Storage Path ---------- */

function getStoragePath(fileUrl) {

    if (!fileUrl) return null;

    let path = String(fileUrl).trim();

    try {

        if (/^https?:\/\//i.test(path)) {

            const url = new URL(path);

            const match = url.pathname.match(
                /\/storage\/v1\/object\/(?:public|sign|authenticated)\/report-attachments\/(.+)$/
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


/* ---------- Normalize JSONB Attachments ---------- */

function normalizeAttachments(value) {

    if (!value) return [];

    if (Array.isArray(value)) {
        return value;
    }

    if (typeof value === "string") {

        try {

            const parsed = JSON.parse(value);

            return Array.isArray(parsed)
                ? parsed
                : [parsed];

        } catch {

            return [value];

        }
    }

    if (typeof value === "object") {
        return [value];
    }

    return [];
}


/* ---------- Generate Signed Attachment URLs ---------- */

async function prepareAttachments(
    supabase,
    attachments
) {

    return Promise.all(

        normalizeAttachments(attachments).map(
            async (item, index) => {

                const originalUrl =
                    typeof item === "string"
                        ? item
                        : item?.file_url ||
                          item?.url ||
                          item?.file_path ||
                          item?.path;

                const filePath =
                    getStoragePath(originalUrl);

                const fileName =
                    item?.file_name ||
                    item?.name ||
                    filePath?.split("/").pop() ||
                    originalUrl
                        ?.split("?")[0]
                        ?.split("/")
                        .pop() ||
                    `Attachment ${index + 1}`;

                const isPdf =
                    item?.file_type === "application/pdf" ||
                    /\.pdf$/i.test(fileName);

                let signedUrl = null;

                try {

                    if (filePath) {

                        const { data, error } =
                            await supabase.storage
                                .from("report-attachments")
                                .createSignedUrl(
                                    filePath,
                                    3600
                                );

                        if (error) throw error;

                        signedUrl =
                            data?.signedUrl || null;

                    } else if (

                        /^https?:\/\//i.test(
                            originalUrl || ""
                        ) &&

                        !originalUrl.includes(
                            "/storage/v1/object/"
                        )

                    ) {

                        signedUrl = originalUrl;

                    }

                } catch (error) {

                    console.error(
                        "Attachment access error:",
                        fileName,
                        error
                    );

                }

                return {
                    id:
                        item?.id ||
                        `${index}-${fileName}`,

                    fileName,
                    signedUrl,
                    isPdf
                };

            }
        )
    );
}


/* ---------- Independent Database Query ---------- */

async function safeQuery(
    query,
    label,
    fallback = null
) {

    try {

        const { data, error } = await query;

        if (error) throw error;

        return {
            data: data ?? fallback,
            error: null
        };

    } catch (error) {

        console.error(
            `${label}:`,
            error?.message,
            error?.details,
            error?.code
        );

        return {
            data: fallback,

            error:
                error?.message ||
                `Unable to load ${label}.`
        };

    }
}


/* =====================================================================
   PROFILE IMAGE
   ===================================================================== */

function ProfileImage({
    profile,
    className
}) {

    return (
        <img
            src={
                profile?.profile_photo_url ||
                DEFAULT_PROFILE
            }
            alt="Profile"
            className={className}
            onError={event => {

                if (
                    !event.currentTarget.src.endsWith(
                        DEFAULT_PROFILE
                    )
                ) {

                    event.currentTarget.src =
                        DEFAULT_PROFILE;

                }

            }}
        />
    );
}


/* =====================================================================
   SUPPORTING EVIDENCE COMPONENT
   ===================================================================== */

function EvidenceList({
    attachments = [],
    emptyMessage = "No supporting evidence attached."
}) {

    if (attachments.length === 0) {

        return <p>{emptyMessage}</p>;

    }

    return attachments.map(attachment => (

        <div
            key={attachment.id}
            className="report-review-photo-item"
        >

            {!attachment.signedUrl ? (

                <p>
                    Unable to access {attachment.fileName}.
                </p>

            ) : attachment.isPdf ? (

                <a
                    href={attachment.signedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="report-review-document"
                >

                    <FontAwesomeIcon
                        icon={faFilePdf}
                    />

                    <span>
                        {attachment.fileName}
                    </span>

                </a>

            ) : (

                <ReportPhoto
                    src={attachment.signedUrl}
                    alt={attachment.fileName}
                    loading="lazy"
                    gallery={attachments.filter(item => item.signedUrl && !item.isPdf).map(item => ({ src: item.signedUrl, alt: item.fileName }))}
                />

            )}

        </div>

    ));
}


/* =====================================================================
   MAIN REPORT PREVIEW COMPONENT
   ===================================================================== */

export default function ReportPreview({
    report,
    onClose,
    onReject,
    onConfirm
}) {

    const supabase = useMemo(
        () => createClient(),
        []
    );


    /* =================================================================
       STATES
       ================================================================= */

    const [loading, setLoading] =
        useState(true);

    const [photoError, setPhotoError] =
        useState("");

    const [reviewError, setReviewError] =
        useState("");

    const [profileError, setProfileError] =
        useState("");

    const [resident, setResident] =
        useState(report?.resident || null);

    const [official, setOfficial] =
        useState(null);

    const [assignment, setAssignment] =
        useState(null);

    const [review, setReview] =
        useState(null);

    const [resolution, setResolution] =
        useState(null);

    const [rejection, setRejection] =
        useState(null);

    const [photos, setPhotos] =
        useState([]);

    const [resolutionEvidence, setResolutionEvidence] =
        useState([]);

    const [rejectionEvidence, setRejectionEvidence] =
        useState([]);


    /* =================================================================
       FETCH REPORT INFORMATION
       ================================================================= */

    useEffect(() => {

        let cancelled = false;

        async function loadReportInformation() {

            if (!report?.id) return;

            setLoading(true);

            setPhotoError("");
            setReviewError("");
            setProfileError("");

            setResident(report.resident || null);
            setOfficial(null);

            setAssignment(null);
            setReview(null);
            setResolution(null);
            setRejection(null);

            setPhotos([]);
            setResolutionEvidence([]);
            setRejectionEvidence([]);

            try {

                /* ---------------------------------------------
                   FETCH REPORT INFORMATION
                   --------------------------------------------- */

                const [
                    residentResult,
                    attachmentsResult,
                    assignmentsResult,
                    reviewsResult
                ] = await Promise.all([

                    // Resident profile
                    report.resident_id

                        ? safeQuery(

                            supabase
                                .from("profiles")
                                .select(`
                                    id,
                                    first_name,
                                    last_name,
                                    phone_number,
                                    address,
                                    profile_photo_url
                                `)
                                .eq(
                                    "id",
                                    report.resident_id
                                )
                                .maybeSingle(),

                            "Resident profile"

                        )

                        : Promise.resolve({
                            data: null,
                            error: null
                        }),


                    // Original supporting evidence
                    safeQuery(

                        supabase
                            .from("report_attachments")
                            .select("*")
                            .eq(
                                "report_id",
                                report.id
                            )
                            .order("uploaded_at", {
                                ascending: true
                            }),

                        "Report attachments",
                        []

                    ),


                    // Assignment information
                    safeQuery(

                        supabase
                            .from("report_assignments")
                            .select("*")
                            .eq(
                                "report_id",
                                report.id
                            )
                            .order("assigned_at", {
                                ascending: false
                            }),

                        "Report assignments",
                        []

                    ),


                    // Previous Super Admin reviews
                    safeQuery(

                        supabase
                            .from("report_reviews")
                            .select("*")
                            .eq(
                                "report_id",
                                report.id
                            )
                            .order("reviewed_at", {
                                ascending: false
                            })
                            .limit(1)
                            .maybeSingle(),

                        "Report reviews"

                    )

                ]);

                if (cancelled) return;


                /* ---------------------------------------------
                   RESIDENT INFORMATION
                   --------------------------------------------- */

                setResident(
                    residentResult.data ||
                    report.resident ||
                    null
                );

                if (residentResult.error) {

                    setProfileError(
                        residentResult.error
                    );

                }


                /* ---------------------------------------------
                   ORIGINAL SUPPORTING EVIDENCE
                   --------------------------------------------- */

                if (attachmentsResult.error) {

                    setPhotoError(
                        "Unable to load supporting evidence."
                    );

                } else {

                    const originalPhotos =
                        await prepareAttachments(
                            supabase,
                            attachmentsResult.data || []
                        );

                    if (cancelled) return;

                    setPhotos(originalPhotos);

                }


                /* ---------------------------------------------
                   OFFICIAL ASSIGNMENT
                   --------------------------------------------- */

                const assignments =
                    assignmentsResult.data || [];

                const activeAssignments =
                    assignments.filter(
                        item =>
                            item.unassigned_at === null
                    );

                const activeAssignment =
                    activeAssignments[0] || null;

                const latestAssignment =
                    activeAssignment ||
                    assignments[0] ||
                    null;


                /* ---------------------------------------------
                   RESOLUTION AND REJECTION QUERIES
                   --------------------------------------------- */

                let resolutionQuery = supabase
                    .from("report_resolutions")
                    .select("*")
                    .eq("report_id", report.id);

                let rejectionQuery = supabase
                    .from("report_rejections")
                    .select("*")
                    .eq("report_id", report.id);


                const isFinalized = [
                    "resolved",
                    "rejected"
                ].includes(report.status);


                // Retrieve submissions associated with
                // the current official assignment.

                if (!isFinalized && activeAssignment) {

                    resolutionQuery = resolutionQuery
                        .eq(
                            "submitted_by",
                            activeAssignment.official_id
                        )
                        .gte(
                            "submitted_at",
                            activeAssignment.assigned_at
                        );

                    rejectionQuery = rejectionQuery
                        .eq(
                            "rejected_by",
                            activeAssignment.official_id
                        )
                        .gte(
                            "rejected_at",
                            activeAssignment.assigned_at
                        );

                }


                // For finalized reports, retrieve the
                // approved submission matching the outcome.

                if (report.status === "resolved") {

                    resolutionQuery = resolutionQuery
                        .eq(
                            "approval_status",
                            "approved"
                        );

                }

                if (report.status === "rejected") {

                    rejectionQuery = rejectionQuery
                        .eq(
                            "approval_status",
                            "approved"
                        );

                }


                const [
                    resolutionsResult,
                    rejectionsResult
                ] = await Promise.all([

                    safeQuery(

                        resolutionQuery
                            .order("submitted_at", {
                                ascending: false
                            })
                            .order("id", {
                                ascending: false
                            })
                            .limit(1)
                            .maybeSingle(),

                        "Report resolutions"

                    ),

                    safeQuery(

                        rejectionQuery
                            .order("rejected_at", {
                                ascending: false
                            })
                            .order("id", {
                                ascending: false
                            })
                            .limit(1)
                            .maybeSingle(),

                        "Report rejections"

                    )

                ]);

                if (cancelled) return;


                /* ---------------------------------------------
                   SUBMISSION INFORMATION
                   --------------------------------------------- */

                const latestResolution =
                    resolutionsResult.data || null;

                const latestRejection =
                    rejectionsResult.data || null;

                const latestReview =
                    reviewsResult.data || null;


                const resolutionDate = getTimestamp(
                    latestResolution?.submitted_at
                );

                const rejectionDate = getTimestamp(
                    latestRejection?.rejected_at
                );


                /* ---------------------------------------------
                   DETERMINE OFFICIAL PROFILE
                   --------------------------------------------- */

                let officialId =
                    latestAssignment?.official_id ||
                    null;

                if (
                    report.status === "resolved" &&
                    latestResolution
                ) {

                    officialId =
                        latestResolution.submitted_by;

                } else if (
                    report.status === "rejected" &&
                    latestRejection
                ) {

                    officialId =
                        latestRejection.rejected_by;

                } else if (
                    activeAssignment &&
                    latestRejection &&
                    rejectionDate > resolutionDate
                ) {

                    officialId =
                        latestRejection.rejected_by;

                } else if (
                    activeAssignment &&
                    latestResolution
                ) {

                    officialId =
                        latestResolution.submitted_by;

                }


                /* ---------------------------------------------
                   OFFICIAL PROFILE
                   --------------------------------------------- */

                let officialProfile = null;

                if (officialId) {

                    const officialResult =
                        await safeQuery(

                            supabase
                                .from("profiles")
                                .select(`
                                    id,
                                    first_name,
                                    last_name,
                                    profile_photo_url
                                `)
                                .eq("id", officialId)
                                .maybeSingle(),

                            "Official profile"

                        );

                    officialProfile =
                        officialResult.data;

                }

                if (cancelled) return;


                setAssignment(latestAssignment);

                setOfficial(officialProfile);

                setResolution(latestResolution);

                setRejection(latestRejection);

                setReview(latestReview);


                /* ---------------------------------------------
                   HANDLE REVIEW ERRORS
                   --------------------------------------------- */

                const reviewErrors = [

                    assignmentsResult.error,

                    reviewsResult.error,

                    resolutionsResult.error,

                    rejectionsResult.error

                ].filter(Boolean);


                if (activeAssignments.length > 1) {

                    reviewErrors.push(
                        "This report has conflicting active assignments."
                    );

                }


                if (reviewErrors.length > 0) {

                    setReviewError(
                        reviewErrors.join(" ")
                    );

                }


                /* ---------------------------------------------
                   OFFICIAL SUPPORTING EVIDENCE
                   --------------------------------------------- */

                const [
                    resolveFiles,
                    rejectFiles
                ] = await Promise.all([

                    prepareAttachments(
                        supabase,
                        latestResolution?.evidence_urls
                    ),

                    prepareAttachments(
                        supabase,
                        latestRejection?.attachment_urls
                    )

                ]);

                if (cancelled) return;

                setResolutionEvidence(resolveFiles);

                setRejectionEvidence(rejectFiles);

            } catch (error) {

                console.error(
                    "Report preview error:",
                    error
                );

                if (!cancelled) {

                    setReviewError(
                        error?.message ||
                        "Unable to load report information."
                    );

                }

            } finally {

                if (!cancelled) {

                    setLoading(false);

                }

            }
        }

        loadReportInformation();

        return () => {

            cancelled = true;

        };

    }, [
        supabase,
        report?.id,
        report?.resident_id,
        report?.resident,
        report?.status,
        report?.updated_at
    ]);


    if (!report) return null;

    const isWalkIn = report.submission_source === "walk_in";
    const reporterName = isWalkIn
        ? report.walk_in_resident_name?.trim() || "Unknown Walk-in Resident"
        : getFullName(resident) || report.resident_name || "Unknown Resident";
    const reporterPhone = isWalkIn
        ? report.walk_in_resident_phone
        : resident?.phone_number;
    const reporterAddress = isWalkIn
        ? report.walk_in_resident_address
        : resident?.address;


    /* =================================================================
       REPORT STATUS AND REVIEW CONDITIONS
       ================================================================= */

    const resolutionDate = getTimestamp(
        resolution?.submitted_at
    );

    const rejectionDate = getTimestamp(
        rejection?.rejected_at
    );


    // Check whether report is finalized

    const isClosed = [
        "resolved",
        "rejected"
    ].includes(report.status);


    // Check whether report has an active assignment

    const isAssigned = Boolean(
        assignment &&
        assignment.unassigned_at === null
    );


    const assignedDate = getTimestamp(
        assignment?.assigned_at
    );


    /* ---------- Validate Resolution Submission ---------- */

    const validResolution = Boolean(

        resolution &&

        isAssigned &&

        resolution.submitted_by ===
            assignment?.official_id &&

        resolutionDate >= assignedDate

    );


    /* ---------- Validate Rejection Submission ---------- */

    const validRejection = Boolean(

        rejection &&

        isAssigned &&

        rejection.rejected_by ===
            assignment?.official_id &&

        rejectionDate >= assignedDate

    );


    /* ---------- Determine Latest Submission ---------- */

    const hasLatestResolution = isClosed

        ? Boolean(
            report.status === "resolved" &&
            resolution?.approval_status === "approved"
        )

        : Boolean(

            validResolution &&

            (
                !validRejection ||
                resolutionDate >= rejectionDate
            )

        );


    const hasLatestRejection = isClosed

        ? Boolean(
            report.status === "rejected" &&
            rejection?.approval_status === "approved"
        )

        : Boolean(

            validRejection &&

            (
                !validResolution ||
                rejectionDate > resolutionDate
            )

        );


    /* ---------- Latest Submission Record ---------- */

    const latestSubmission = hasLatestResolution

        ? resolution

        : hasLatestRejection

            ? rejection

            : null;


    /* ---------- Recommended Final Report Status ---------- */

    const recommendedStatus = hasLatestResolution

        ? "resolved"

        : hasLatestRejection

            ? "rejected"

            : null;


    /* ---------- Submission Approval Status ---------- */

    const submissionApprovalStatus =
        latestSubmission?.approval_status || null;


    const isPendingApproval =
        submissionApprovalStatus === "pending";


    /* ---------- Returned Submission Condition ---------- */

    const isReturned =

        submissionApprovalStatus === "rejected" &&

        report.status === "in_progress";


    /* ---------- Super Admin Review Eligibility ---------- */

    const canReview =

        !loading &&

        !reviewError &&

        !isClosed &&

        isAssigned &&

        report.status === "in_progress" &&

        !report.archived_at &&

        Boolean(recommendedStatus) &&

        isPendingApproval;


    /*
        Both buttons are enabled whenever an
        eligible submission is awaiting approval.

        Confirm Report:
        Approves the official's recommended outcome.

        Reject Report:
        Returns the submission to the assigned official.
    */

    const canResolve = canReview;

    const canReject = canReview;


    /* ---------- Official Checking Date ---------- */

    const checkedDate = hasLatestRejection

        ? rejection?.rejected_at

        : hasLatestResolution

            ? resolution?.submitted_at

            : null;


    /* ---------- Official Review Remarks ---------- */

    const reviewRemarks = hasLatestRejection

        ? rejection?.additional_details ||
          getRejectionReason(
              rejection?.rejection_reason
          )

        : hasLatestResolution

            ? resolution?.resolution_details

            : null;


    const statusIcon =
        STATUS_ICONS[report.status];

    const priorityIcon =
        PRIORITY_ICONS[report.priority];


    /* =================================================================
       MAIN JSX
       ===================================================================== */

    return (

        <div className="report-review-overlay report-review-inline">

            <div className="report-review-modal">


                {/* =============================================
                    HEADER
                    ============================================= */}

                <div className="report-review-header">

                    <span className="report-review-id">

                        Report ID: #{
                            report.report_number != null

                                ? String(report.report_number)
                                    .padStart(3, "0")

                                : "—"
                        }

                    </span>

                    <button
                        type="button"
                        className="report-review-close-bttn"
                        onClick={onClose}
                        aria-label="Close report preview"
                    >

                        <FontAwesomeIcon
                            icon={faXmark}
                        />

                    </button>

                </div>


                {/* =============================================
                    TITLE, STATUS AND PRIORITY
                    ============================================= */}

                <div className="report-review-title-section">

                    <h2>

                        {report.title ||
                            "Untitled Report"}

                    </h2>

                    <div className="report-review-labels">


                        {/* Status */}

                        <span
                            className={`report-status status-${report.status}`}
                        >

                            {statusIcon && (

                                <FontAwesomeIcon
                                    icon={statusIcon}
                                />

                            )}

                            {STATUS_LABELS[report.status] ||
                                report.status}

                        </span>


                        {/* Priority */}

                        {report.priority && (

                            <span
                                className={`report-priority priority-${report.priority}`}
                            >

                                {priorityIcon && (

                                    <FontAwesomeIcon
                                        icon={priorityIcon}
                                    />

                                )}

                                {PRIORITY_LABELS[
                                    report.priority
                                ] || report.priority}

                            </span>

                        )}

                    </div>

                </div>


                {/* =============================================
                    ORIGINAL RESIDENT REPORT
                    ============================================= */}

                <section className="report-review-section">

                    <div className="report-review-section-header">

                        <h3>
                            {isWalkIn ? "Resident Report (Walk-in)" : "Resident Report (Online Submission)"}
                        </h3>

                    </div>


                    {/* Resident and Report Information */}

                    <div className="report-review-information">


                        {/* Resident Profile */}

                        <div className="report-review-resident">

                            <ProfileImage
                                profile={isWalkIn ? null : resident}
                                className="report-review-avatar"
                            />

                            <div className="report-review-resident-details">

                                <p>

                                    {reporterName}

                                </p>

                                <p>

                                    <FontAwesomeIcon
                                        icon={faPhone}
                                    />

                                    {reporterPhone ||
                                        "No phone number"}

                                </p>

                                <p>

                                    <FontAwesomeIcon
                                        icon={faLocationDot}
                                    />

                                    {reporterAddress ||
                                        "No address provided"}

                                </p>

                                {isWalkIn && <p>Walk-in / Official Encoded</p>}

                                {!isWalkIn && profileError && (

                                    <p>
                                        Profile information is incomplete.
                                    </p>

                                )}

                            </div>

                        </div>


                        {/* Report Metadata */}

                        <div className="report-review-metadata">

                            <div>

                                <FontAwesomeIcon
                                    icon={faCalendarDays}
                                />

                                <div>

                                    <label>
                                        Date Reported
                                    </label>

                                    <p>

                                        {formatDate(
                                            report.created_at
                                        )}

                                    </p>

                                </div>

                            </div>


                            <div>

                                <FontAwesomeIcon
                                    icon={faLocationDot}
                                />

                                <div>

                                    <label>
                                        Location
                                    </label>

                                    <p>

                                        {report.location ||
                                            "Location not provided"}

                                    </p>

                                </div>

                            </div>


                            <div>

                                <FontAwesomeIcon
                                    icon={faFileLines}
                                />

                                <div>

                                    <label>
                                        Type
                                    </label>

                                    <p>

                                        {TYPE_LABELS[
                                            report.report_type
                                        ] || report.report_type}

                                    </p>

                                </div>

                            </div>

                        </div>

                    </div>


                    {/* Report Description */}

                    <div className="report-review-description">

                        <label>
                            Report Description
                        </label>

                        <p>

                            {report.description ||
                                "No description provided."}

                        </p>

                    </div>


                    {/* Original Supporting Evidence */}

                    <div className="report-review-evidence">

                        <h3>
                            Supporting Evidence
                        </h3>

                        <div className="report-review-photos">

                            {photoError ? (

                                <p>
                                    {photoError}
                                </p>

                            ) : photos.length > 0 ? (

                                <EvidenceList
                                    attachments={photos}
                                />

                            ) : loading ? (

                                <p>
                                    Loading supporting evidence...
                                </p>

                            ) : (

                                <p>
                                    No supporting evidence attached.
                                </p>

                            )}

                        </div>

                    </div>

                </section>


                {/* =============================================
                    BARANGAY OFFICIAL CHECKING INFORMATION
                    ============================================= */}

                <section className="report-review-section">

                    <div className="report-review-section-header">

                        <h3>
                            Barangay Official Checking Information
                        </h3>

                    </div>


                    {/* Review Error */}

                    {reviewError && (

                        <p
                            className="report-review-error"
                            role="alert"
                        >

                            {reviewError}

                        </p>

                    )}


                    <div className="report-review-official-information">


                        {/* Checked By */}

                        <div className="report-review-checked-by">

                            <label>

                                {checkedDate

                                    ? "Checked By"

                                    : "Assigned Official"}

                            </label>

                            <div>

                                {official?.profile_photo_url ? (

                                    <ProfileImage
                                        profile={official}
                                        className="report-review-official-avatar"
                                    />

                                ) : (

                                    <span className="report-review-official-avatar">

                                        <FontAwesomeIcon
                                            icon={faUser}
                                        />

                                    </span>

                                )}

                                <p>

                                    {loading

                                        ? "Loading..."

                                        : getFullName(official) ||

                                          (
                                              assignment

                                                  ? "Official name unavailable"

                                                  : "Unassigned"
                                          )}

                                </p>

                            </div>

                        </div>


                        {/* Date Checked */}

                        <div className="report-review-date-checked">

                            <FontAwesomeIcon
                                icon={faCalendarDays}
                            />

                            <div>

                                <label>
                                    Date Checked
                                </label>

                                <p>

                                    {checkedDate

                                        ? formatDate(
                                            checkedDate,
                                            true
                                        )

                                        : "Not yet checked"}

                                </p>

                            </div>

                        </div>

                    </div>


                    {/* Review Remarks */}

                    <div className="report-review-explanation">

                        <label className="admin-explanation">

                            Review Remarks

                        </label>

                        

                    </div>


                    {/* =========================================
                        RESOLUTION SUBMISSION
                        ========================================= */}

                    {hasLatestResolution && (

                        <div className="report-review-submission">

                            <h3>
                                Resolution Submission
                            </h3>


                            {/* Resolution Details */}

                            <div className="report-review-description">

                                <label>
                                    Resolution Details
                                </label>

                                <p>

                                    {resolution?.resolution_details ||
                                        "No details provided."}

                                </p>

                            </div>


                            {/* Recommended Outcome */}

                            <div className="report-review-description">

                                <label>
                                    Recommended Outcome
                                </label>

                                <p>
                                    Resolved
                                </p>

                            </div>


                            {/* Approval Status */}

                            <div className="report-review-description">

                                <label>
                                    Approval Status
                                </label>

                                <p>

                                    {APPROVAL_STATUS_LABELS[
                                        resolution?.approval_status
                                    ] || "Not available"}

                                </p>

                            </div>


                            {/* Resolution Evidence */}

                            <div className="report-review-evidence">

                                <h3>
                                    Resolution Evidence
                                </h3>

                                <div className="report-review-photos">

                                    <EvidenceList
                                        attachments={resolutionEvidence}
                                        emptyMessage="No resolution evidence attached."
                                    />

                                </div>

                            </div>

                        </div>

                    )}


                    {/* =========================================
                        REJECTION REQUEST
                        ========================================= */}

                    {hasLatestRejection && (

                        <div className="report-review-submission">

                            <h3>
                                Rejection Request
                            </h3>


                            {/* Rejection Reason */}

                            <div className="report-review-description">

                                <label>
                                    Rejection Reason
                                </label>

                                <p>

                                    {getRejectionReason(
                                        rejection?.rejection_reason
                                    )}

                                </p>

                            </div>


                            {/* Additional Details */}

                            <div className="report-review-description">

                                <label>
                                    Additional Details
                                </label>

                                <p>

                                    {rejection?.additional_details ||
                                        "No additional details."}

                                </p>

                            </div>


                            {/* Recommended Outcome */}

                            <div className="report-review-description">

                                <label>
                                    Recommended Outcome
                                </label>

                                <p>
                                    Rejected
                                </p>

                            </div>


                            {/* Approval Status */}

                            <div className="report-review-description">

                                <label>
                                    Approval Status
                                </label>

                                <p>

                                    {APPROVAL_STATUS_LABELS[
                                        rejection?.approval_status
                                    ] || "Not available"}

                                </p>

                            </div>


                            {/* Rejection Evidence */}

                            <div className="report-review-evidence">

                                <h3>
                                    Rejection Evidence
                                </h3>

                                <div className="report-review-photos">

                                    <EvidenceList
                                        attachments={rejectionEvidence}
                                        emptyMessage="No rejection evidence attached."
                                    />

                                </div>

                            </div>

                        </div>

                    )}

                </section>


                {/* =============================================
                    PREVIOUS REVIEW RECORD
                    ============================================= */}

                {review && (

                    <section className="report-review-section">

                        <div className="report-review-section-header">

                            <h3>
                                Recorded Review
                            </h3>

                        </div>

                        <div className="report-review-description">

                            <label>
                                Decision
                            </label>

                            <p>

                                {review.decision === "approved"

                                    ? "Submission Approved"

                                    : review.decision === "rejected"

                                        ? "Submission Returned"

                                        : review.decision === "needs_information"

                                            ? "Needs Additional Information"

                                            : review.decision ||
                                              "Not available"}

                            </p>

                            <label>
                                Review Explanation
                            </label>

                            <p>

                                {review.explanation ||
                                    "No explanation provided."}

                            </p>

                            <label>
                                Date Reviewed
                            </label>

                            <p>

                                {formatDate(
                                    review.reviewed_at,
                                    true
                                )}

                            </p>

                        </div>

                    </section>

                )}


                {/* =============================================
                    REVIEW ACTIONS
                ============================================= */}

                {!isClosed && (

                    <div className="report-review-actions">

                        {/* Return Official Submission for Revision */}

                        <button
                            type="button"
                            className="report-review-reject-bttn"
                            disabled={!canReject}
                            title={
                                canReject
                                    ? "Return the submission to the assigned Barangay Official"
                                    : "No eligible submission awaiting review"
                            }
                            onClick={() => {

                                if (canReject) {

                                    onReject?.(
                                        recommendedStatus
                                    );

                                }

                            }}
                        >

                            <FontAwesomeIcon
                                icon={faCircleXmark}
                            />

                            Return for Revision

                        </button>


                        {/* Approve Official Submission */}

                        <button
                            type="button"
                            className="report-review-confirm-bttn"
                            disabled={!canResolve}
                            title={
                                canResolve
                                    ? `Approve the official's recommendation to mark this report as ${recommendedStatus}`
                                    : "No eligible submission awaiting review"
                            }
                            onClick={() => {

                                if (canResolve) {

                                    onConfirm?.(
                                        recommendedStatus
                                    );

                                }

                            }}
                        >

                            <FontAwesomeIcon
                                icon={faCircleCheck}
                            />

                            {recommendedStatus === "resolved"
                                ? "Approve Resolution"
                                : recommendedStatus === "rejected"
                                    ? "Approve Rejection"
                                    : "Approve Submission"}

                        </button>

                    </div>

                )}


                {/* =============================================
                    RETURNED SUBMISSION NOTICE
                    ============================================= */}

                {!loading &&
                    !reviewError &&
                    !isClosed &&
                    isReturned && (

                    <div className="report-review-notice">

                        <FontAwesomeIcon
                            icon={faCircleInfo}
                        />

                        <div>

                            <strong>
                                Submission Returned
                            </strong>

                            <p>

                                This submission has been returned
                                to the assigned Barangay Official
                                for further review and correction.

                            </p>


                            {/* Super Admin Feedback */}

                            {latestSubmission?.review_explanation && (

                                <p>

                                    <strong>
                                        Review Feedback:{" "}
                                    </strong>

                                    {latestSubmission.review_explanation}

                                </p>

                            )}


                            {/* Return Date */}

                            {latestSubmission?.reviewed_at && (

                                <p>

                                    <strong>
                                        Date Returned:{" "}
                                    </strong>

                                    {formatDate(
                                        latestSubmission.reviewed_at,
                                        true
                                    )}

                                </p>

                            )}

                            <p>

                                Waiting for the official to
                                submit a revised decision.

                            </p>

                        </div>

                    </div>

                )}


                {/* =============================================
                    REVIEW AVAILABILITY NOTICE
                    ============================================= */}

                {!loading &&
                    !reviewError &&
                    !isClosed &&
                    !isReturned &&
                    !canReview && (

                    <div className="report-review-notice">

                        <FontAwesomeIcon
                            icon={faCircleInfo}
                        />

                        <p>

                            {!isAssigned

                                ? "This report has not been assigned to a barangay official."

                                : "Waiting for an eligible resolution or rejection submission."}

                        </p>

                    </div>

                )}


            </div>

        </div>

    );
}
