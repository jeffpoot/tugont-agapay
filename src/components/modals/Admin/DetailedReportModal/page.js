
"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import MapModal from "@/components/map/page";
import MapPreviewWrapper from "@/components/map/MapPreviewWrapper";
import ResolveSubmissionModal from "@/components/modals/Admin/ResolveSubmissionModal/page";
import RejectionRequest from "@/components/modals/Admin/RejectionRequest/Page";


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
    faCircleInfo
} from "@fortawesome/free-solid-svg-icons";

const statusLabels = {
    pending: "Pending",
    in_progress: "In Progress",
    rejected: "Rejected",
    resolved: "Resolved"
};

const priorityLabels = {
    urgent: "Urgent",
    attention_needed: "Attention Needed",
    non_urgent: "Non-Urgent"
};

function formatDate(value) {
    if (!value) return "Not provided";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Not provided";

    return date.toLocaleDateString("en-PH", {
        month: "long",
        day: "numeric",
        year: "numeric"
    });
}

function formatDateTime(value) {
    if (!value) return "Not provided";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Not provided";

    return date.toLocaleString("en-PH", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

function isValidCoordinate(value) {
    return value !== null &&
        value !== undefined &&
        value !== "" &&
        Number.isFinite(Number(value));
}

function getStoragePath(fileUrl) {
    if (!fileUrl) return null;

    let path = String(fileUrl).trim();

    try {
        if (/^https?:\/\//i.test(path)) {
            const url = new URL(path);
            const marker = "/storage/v1/object/";
            const index = url.pathname.indexOf(marker);

            if (index === -1) return null;

            const storagePath = url.pathname.substring(index + marker.length);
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
        console.error("Invalid attachment path:", error);
        return null;
    }
}

export default function ReportDetailsModal({
    report,
    onClose,
    onAccept,
    onWithdraw,
    onResolve,
    onReject,
    onViewProfile
}) {
    const supabase = useMemo(() => createClient(), []);

    const [resident, setResident] = useState(null);
    const [loadingResident, setLoadingResident] = useState(true);
    const [photos, setPhotos] = useState([]);
    const [loadingPhotos, setLoadingPhotos] = useState(true);
    const [photoError, setPhotoError] = useState("");
    const [isMapOpen, setIsMapOpen] = useState(false);
    const [showResolveModal, setShowResolveModal] = useState(false);
    const [showRejectionModal, setShowRejectionModal] = useState(false);

    const isAssigned = Boolean(report?.assigned_official);
    const isClosed = ["resolved", "rejected"].includes(report?.status);
    const hasCoordinates =
        isValidCoordinate(report?.latitude) &&
        isValidCoordinate(report?.longitude);

    useEffect(() => {
        let cancelled = false;

        async function loadResident() {
            setLoadingResident(true);
            setResident(null);

            try {
                if (!report?.resident_id) return;

                const { data, error } = await supabase
                    .from("profiles")
                    .select(`
                        id,
                        first_name,
                        last_name,
                        email,
                        phone_number,
                        profile_photo_url,
                        role
                    `)
                    .eq("id", report.resident_id)
                    .maybeSingle();

                if (error) throw error;

                if (!cancelled && data) {
                    const fullName = [
                        data.first_name,
                        data.last_name
                    ].filter(Boolean).join(" ").trim();

                    setResident({
                        ...data,
                        full_name: fullName || "Resident"
                    });
                }
            } catch (error) {
                console.error("Resident profile error:", error);
            } finally {
                if (!cancelled) setLoadingResident(false);
            }
        }

        loadResident();

        return () => {
            cancelled = true;
        };
    }, [supabase, report?.resident_id]);

    useEffect(() => {
        let cancelled = false;

        async function loadPhotos() {
            setLoadingPhotos(true);
            setPhotoError("");
            setPhotos([]);

            try {
                if (!report?.id) return;

                const { data, error } = await supabase
                    .from("report_attachments")
                    .select("*")
                    .eq("report_id", report.id);

                if (error) throw error;

                const attachments = await Promise.all(
                    (data || []).map(async attachment => {
                        const originalUrl = attachment.file_url;
                        const filePath = getStoragePath(originalUrl);

                        if (!filePath) {
                            return {
                                ...attachment,
                                signedUrl:
                                    /^https?:\/\//i.test(originalUrl || "") &&
                                    !originalUrl.includes("/storage/v1/object/")
                                        ? originalUrl
                                        : null
                            };
                        }

                        const {
                            data: signedData,
                            error: signedError
                        } = await supabase.storage
                            .from("report-attachments")
                            .createSignedUrl(filePath, 3600);

                        if (signedError) {
                            console.error("Signed URL error:", signedError);
                            return {
                                ...attachment,
                                signedUrl: null
                            };
                        }

                        return {
                            ...attachment,
                            signedUrl: signedData?.signedUrl || null
                        };
                    })
                );

                if (!cancelled) {
                    setPhotos(attachments);

                    if (
                        attachments.length > 0 &&
                        attachments.every(photo => !photo.signedUrl)
                    ) {
                        setPhotoError(
                            "Attachments were found, but their images could not be accessed."
                        );
                    }
                }
            } catch (error) {
                console.error("Photo loading failed:", error);

                if (!cancelled) {
                    setPhotoError("Unable to load attached photos.");
                    setPhotos([]);
                }
            } finally {
                if (!cancelled) setLoadingPhotos(false);
            }
        }

        loadPhotos();

        return () => {
            cancelled = true;
        };
    }, [supabase, report?.id]);

    if (!report) return null;

    return (
        <>
            <div
                className="report-details-overlay"
                onClick={event => {
                    if (event.target === event.currentTarget) {
                        onClose?.();
                    }
                }}
            >
                <div className="report-details-modal">

                    <div className="report-details-header">
                        <button
                            type="button"
                            className="report-details-back-bttn"
                            onClick={() => onClose?.()}
                        >
                            <FontAwesomeIcon icon={faArrowLeft} />
                        </button>

                        <div>
                            <h2>Complaint Details</h2>
                            <p>
                                View detailed information about this complaint.
                            </p>
                        </div>
                    </div>

                    <div className="report-details-content">

                        <section className="report-details-left">

                            <div className="report-assignment-banner">
                                <div>
                                    <FontAwesomeIcon icon={faCheckCircle} />
                                    <span>
                                        {isAssigned
                                            ? `Assigned to ${report.assigned_official}.`
                                            : "This case is currently unassigned."}
                                    </span>
                                </div>

                                {!isClosed && (
                                    isAssigned ? (
                                        <button
                                            type="button"
                                            className="withdraw-case-bttn"
                                            onClick={() => onWithdraw?.(report)}
                                        >
                                            Withdraw
                                        </button>
                                    ) : (
                                        <button
                                            type="button"
                                            className="accept-case-bttn"
                                            onClick={() => onAccept?.(report)}
                                        >
                                            Accept Case
                                        </button>
                                    )
                                )}
                            </div>

                            <div className="report-details-section">

                                <div className="report-details-section-title">
                                    <FontAwesomeIcon icon={faFileLines} />
                                    <h3>Basic Information</h3>
                                </div>

                                <div className="report-basic-information">

                                    <div className="report-information-column">

                                        <div className="report-information-item">
                                            <label>Complaint ID</label>
                                            <p>{report.report_number || report.id}</p>
                                        </div>

                                        <div className="report-information-item">
                                            <label>Title</label>
                                            <p>{report.title || "Not provided"}</p>
                                        </div>

                                        <div className="report-information-item">
                                            <label>Type</label>
                                            <p>
                                                {report.report_type === "disaster_report"
                                                    ? "Disaster Report"
                                                    : "Community Complaint"}
                                            </p>
                                        </div>

                                        <div className="report-information-item">
                                            <label>Category</label>
                                            <p>{report.category || "Not provided"}</p>
                                        </div>

                                        <div className="report-information-item">
                                            <label>Description</label>
                                            <p>{report.description || "Not provided"}</p>
                                        </div>
                                    </div>

                                    <div className="report-information-column">

                                        <div className="report-information-item">
                                            <label>Status</label>
                                            <span
                                                className={`report-status status-${report.status}`}
                                            >
                                                <FontAwesomeIcon icon={faClock} />
                                                {statusLabels[report.status] || report.status}
                                            </span>
                                        </div>

                                        <div className="report-information-item">
                                            <label>Priority</label>
                                            <span
                                                className={`report-priority priority-${report.priority}`}
                                            >
                                                <FontAwesomeIcon
                                                    icon={
                                                        report.priority === "urgent"
                                                            ? faTriangleExclamation
                                                            : faCircleInfo
                                                    }
                                                />
                                                {priorityLabels[report.priority] || report.priority}
                                            </span>
                                        </div>

                                        <div className="report-information-item">
                                            <label>Incident Date & Time</label>
                                            <p>{formatDateTime(report.incident_datetime)}</p>
                                        </div>

                                        <div className="report-information-item">
                                            <label>Location</label>
                                            <p>{report.location || "Not provided"}</p>
                                        </div>

                                        <div className="report-information-item">
                                            <label>Date Submitted</label>
                                            <p>{formatDate(report.created_at)}</p>
                                        </div>

                                        <div className="report-information-item">
                                            <label>Last Updated</label>
                                            <p>{formatDate(report.updated_at)}</p>
                                        </div>
                                    </div>
                                </div>

                                {!isClosed && (
                                    <div className="report-details-actions">
                                        <button
                                            type="button"
                                            className="resolve-case-bttn"
                                            onClick={() => setShowResolveModal(true)}
                                        >
                                            Resolve Case
                                        </button>

                                        <button
                                            type="button"
                                            className="reject-case-bttn"
                                            onClick={() => setShowRejectionModal(true)}
                                        >
                                            Reject Case
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="report-details-section">
                                <div className="report-details-section-title">
                                    <FontAwesomeIcon icon={faImages} />
                                    <h3>Attached Photos</h3>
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
                                                    <img
                                                        src={photo.signedUrl}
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
                                                            event.currentTarget.style.display =
                                                                "none";
                                                        }}
                                                    />
                                                ) : (
                                                    <p>Unable to load image.</p>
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

                        <section className="report-details-right">

                            <div className="report-details-section">
                                <div className="report-details-section-title">
                                    <FontAwesomeIcon icon={faLocationDot} />
                                    <h3>Location</h3>
                                </div>

                                <section className="report-location-section">
                                    <h3>📍 Report Location</h3>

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
                                                latitude={Number(report.latitude)}
                                                longitude={Number(report.longitude)}
                                            />
                                        ) : (
                                            <div className="report-map-placeholder">
                                                <FontAwesomeIcon icon={faLocationDot} />
                                                <p>
                                                    No pinned coordinates available.
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    {hasCoordinates && (
                                        <p className="Complaint-map-selected">
                                            <span>Location recorded</span>
                                            <span>
                                                {report.latitude}, {report.longitude}
                                            </span>
                                        </p>
                                    )}
                                </section>

                                <p>
                                    {report.location || "Location not provided"}
                                </p>
                            </div>

                            <div className="report-details-section">
                                <div className="report-details-section-title">
                                    <FontAwesomeIcon icon={faUser} />
                                    <h3>Submitted By</h3>
                                </div>

                                <div className="report-submitted-by">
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

                                    <div className="report-submitter-information">
                                        <h4>
                                            {loadingResident
                                                ? "Loading resident..."
                                                : resident?.full_name || "Resident"}
                                        </h4>

                                        <p>
                                            {resident?.phone_number ||
                                                "No phone number"}
                                        </p>

                                        <p>
                                            {resident?.email || "No email"}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        className="report-view-profile-bttn"
                                        onClick={() => onViewProfile?.(resident)}
                                    >
                                        <FontAwesomeIcon icon={faEye} />
                                        View Profile
                                    </button>
                                </div>
                            </div>
                        </section>
                    </div>
                </div>
            </div>

            {isMapOpen && hasCoordinates && (
                <MapModal
                    isOpen={isMapOpen}
                    onClose={() => setIsMapOpen(false)}
                    latitude={Number(report.latitude)}
                    longitude={Number(report.longitude)}
                    readOnly={true}
                />
            )}

            <ResolveSubmissionModal
                isOpen={showResolveModal}
                onClose={() => setShowResolveModal(false)}
                onSubmit={async ({ resolutionDetails, attachedFile }) => {
                    await onResolve?.(report, {
                        resolutionDetails,
                        attachedFile
                    });
                    setShowResolveModal(false);
                }}
            />
            
            <RejectionRequest
                isOpen={showRejectionModal}
                onClose={() => setShowRejectionModal(false)}
                onSubmit={async (rejectionData) => {
                    await onReject?.(report, rejectionData);
                    setShowRejectionModal(false);
                }}
/>
        </>
    );
}
