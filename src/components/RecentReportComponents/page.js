"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faClock, faSpinner, faCircleCheck, faFileCircleXmark,
    faCircleInfo, faCalendarDays, faLocationDot, faComment, faEye
} from "@fortawesome/free-solid-svg-icons";

const statusLabels = {
    pending: "Pending",
    in_progress: "In Progress",
    rejected: "Rejected",
    resolved: "Resolved"
};

const statusIcons = {
    pending: faClock,
    in_progress: faSpinner,
    rejected: faFileCircleXmark,
    resolved: faCircleCheck
};

function formatDate(value) {
    if (!value) return "Date unavailable";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date unavailable";
    return date.toLocaleDateString("en-PH", {
        month: "2-digit", day: "2-digit", year: "numeric",
        timeZone: "Asia/Manila"
    });
}

export default function RecentReports({ report, onViewDetails, onCancel }) {
    const status = String(report.status || "").trim().toLowerCase().replace(/[ -]+/g, "_");

    return (
        <article className="recent-report-card">
            <div className="recent-report-main">
                <div className="recent-report-heading">
                    <span className={`report-status status-${status}`}>
                        <FontAwesomeIcon icon={statusIcons[status] || faCircleInfo} aria-hidden="true" />
                        {statusLabels[status] || report.status || "Unknown"}
                    </span>
                    <h2>{report.title || "Untitled report"}</h2>
                    <span className="recent-report-submitted">
                        <FontAwesomeIcon icon={faCalendarDays} aria-hidden="true" />
                        {formatDate(report.created_at)}
                    </span>
                </div>

                <div className="recent-report-information">
                    <p className="recent-report-line">
                        <FontAwesomeIcon icon={faLocationDot} aria-hidden="true" />
                        <span>{report.location || "Location not provided"}</span>
                    </p>
                    <p className="recent-report-line">
                        <FontAwesomeIcon icon={faComment} aria-hidden="true" />
                        <span className="recent-report-excerpt">{report.description || "No description provided"}</span>
                    </p>
                    <p className="recent-report-reference">Report no: {report.report_number ?? "Not assigned"}</p>
                </div>
            </div>

            <div className="recent-report-actions">
                <button type="button" className="view-details-bttn"
                    onClick={() => onViewDetails?.(report)}>
                    <FontAwesomeIcon icon={faEye} aria-hidden="true" />
                    View Details
                </button>
                {status === "pending" && (
                    <button type="button" className="cancel-report-bttn"
                        onClick={() => onCancel?.(report)}>
                        Cancel
                    </button>
                )}
            </div>
        </article>
    );
}
