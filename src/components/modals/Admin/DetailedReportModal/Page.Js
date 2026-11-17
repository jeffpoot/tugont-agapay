
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faArrowLeft,
    faFileLines,
    faLocationDot,
    faUser,
    faImages,
    faCalendarDays,
    faEye,
    faCheckCircle,
    faClock,
    faTriangleExclamation,
    faXmark
} from "@fortawesome/free-solid-svg-icons";

export default function ReportDetailsModal({
    report,
    onClose,
    onWithdraw,
    onResolve,
    onReject,
    onViewProfile
}) {

    const statusLabels = {
        pending: "Pending",
        in_progress: "In Progress",
        rejected: "Rejected",
        resolved: "Resolved"
    };

    const priorityLabels = {
        urgent: "Urgent",
        non_urgent: "Non-Urgent"
    };

    function formatDate(date) {
        if (!date) return "Not provided";

        return new Date(date).toLocaleDateString("en-PH", {
            month: "long",
            day: "numeric",
            year: "numeric"
        });
    }

    // Sample Attached Photos
    const attachedPhotos = report.photos || [];

    return (
        <div className="report-details-overlay">

            <div className="report-details-modal">

                {/* Modal Header */}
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
                        <p>View detailed information about this complaint.</p>
                    </div>

                </div>


                {/* Modal Content */}
                <div className="report-details-content">

                    {/* Left Column */}
                    <section className="report-details-left">


                        {/* Assignment Banner */}
                        <div className="report-assignment-banner">

                            <div>
                                <FontAwesomeIcon icon={faCheckCircle} />

                                <span>
                                    {report.is_assigned
                                        ? "You are currently assigned to this case."
                                        : "This case is currently unassigned."
                                    }
                                </span>
                            </div>

                            {report.is_assigned && (
                                <button
                                    type="button"
                                    className="withdraw-case-bttn"
                                    onClick={() => onWithdraw?.(report)}
                                >
                                    Withdraw
                                </button>
                            )}

                        </div>


                        {/* Basic Information */}
                        <div className="report-details-section">

                            <div className="report-details-section-title">
                                <FontAwesomeIcon icon={faFileLines} />
                                <h3>Basic Information</h3>
                            </div>

                            <div className="report-basic-information">

                                {/* Left Information */}
                                <div className="report-information-column">

                                    <div className="report-information-item">
                                        <label>Complaint ID</label>
                                        <p>{report.report_number || report.id}</p>
                                    </div>

                                    <div className="report-information-item">
                                        <label>Title</label>
                                        <p>{report.title}</p>
                                    </div>

                                    <div className="report-information-item">
                                        <label>Type</label>
                                        <p>{report.type || "Community Complaint"}</p>
                                    </div>

                                    <div className="report-information-item">
                                        <label>Category</label>
                                        <p>{report.category}</p>
                                    </div>

                                    <div className="report-information-item">
                                        <label>Description</label>
                                        <p>{report.description}</p>
                                    </div>

                                </div>


                                {/* Right Information */}
                                <div className="report-information-column">

                                    <div className="report-information-item">
                                        <label>Status</label>

                                        <span className={`report-status status-${report.status}`}>
                                            {statusLabels[report.status] || report.status}
                                        </span>
                                    </div>

                                    <div className="report-information-item">
                                        <label>Priority</label>

                                        <span className={`report-priority priority-${report.priority}`}>
                                            {priorityLabels[report.priority] || report.priority}
                                        </span>
                                    </div>

                                    <div className="report-information-item">
                                        <label>Time & Date</label>
                                        <p>{formatDate(report.created_at)}</p>
                                    </div>

                                    <div className="report-information-item">
                                        <label>Location</label>
                                        <p>{report.location}</p>
                                    </div>

                                    <div className="report-information-item">
                                        <label>Last Updated</label>
                                        <p>{formatDate(report.updated_at)}</p>
                                    </div>

                                </div>

                            </div>


                            {/* Report Actions */}
                            <div className="report-details-actions">

                                <button
                                    type="button"
                                    className="resolve-case-bttn"
                                    onClick={() => onResolve?.(report)}
                                >
                                    Resolve Case
                                </button>

                                <button
                                    type="button"
                                    className="reject-case-bttn"
                                    onClick={() => onReject?.(report)}
                                >
                                    Reject Case
                                </button>

                            </div>

                        </div>


                        {/* Attached Photos */}
                        <div className="report-details-section">

                            <div className="report-details-section-title">
                                <FontAwesomeIcon icon={faImages} />
                                <h3>Attached Photos</h3>
                            </div>

                            <div className="report-attached-photos">

                                {attachedPhotos.length > 0 ? (

                                    attachedPhotos.map((photo, index) => (
                                        <div
                                            className="report-photo-item"
                                            key={index}
                                        >
                                            <img
                                                src={photo.url}
                                                alt={`Attached evidence ${index + 1}`}
                                            />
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


                    {/* Right Column */}
                    <section className="report-details-right">


                        {/* Location */}
                        <div className="report-details-section">

                            <div className="report-details-section-title">
                                <FontAwesomeIcon icon={faLocationDot} />
                                <h3>Location</h3>
                            </div>

                            <div className="report-location-map">

                                {/* Map Placeholder */}
                                <div className="report-map-placeholder">
                                    <FontAwesomeIcon icon={faLocationDot} />
                                    <p>Map Location Preview</p>
                                </div>

                                <p>Tap the map to move the pin.</p>

                                <button type="button">
                                    Use / Set Current Location
                                </button>

                            </div>

                        </div>


                        {/* Submitted By */}
                        <div className="report-details-section">

                            <div className="report-details-section-title">
                                <FontAwesomeIcon icon={faUser} />
                                <h3>Submitted By</h3>
                            </div>

                            <div className="report-submitted-by">

                                <img
                                    src={report.resident?.profile_image || "/images/default-profile.png"}
                                    alt="Resident Profile"
                                    className="report-submitter-avatar"
                                />

                                <div className="report-submitter-information">
                                    <h4>{report.resident?.full_name}</h4>
                                    <p>{report.resident?.phone_number}</p>
                                    <p>{report.resident?.email}</p>
                                </div>

                                <button
                                    type="button"
                                    className="report-view-profile-bttn"
                                    onClick={() => onViewProfile?.(report.resident)}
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
    );
}
