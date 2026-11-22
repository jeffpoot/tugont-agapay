
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faClock,
    faTriangleExclamation,
    faCircleInfo,
    faCalendarDays,
    faLocationDot,
    faEye
} from "@fortawesome/free-solid-svg-icons";

export default function CompactReportCard({ report, onViewDetails }) {

    function formatDate(date) {
        return new Date(date).toLocaleDateString("en-PH", {
            month: "2-digit",
            day: "2-digit",
            year: "numeric"
        });
    }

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

    return (
        <article className="compact-report-card">

            {/* Report Main Information */}
            <div className="compact-report-main">

                {/* Status */}
                <span className={`report-status status-${report.status}`}>
                    <FontAwesomeIcon icon={faClock} />
                    {statusLabels[report.status] || report.status}
                </span>

                {/* Report Title */}
                <h2>{report.title}</h2>

                {/* Date */}
                <span className="compact-report-date">
                    <FontAwesomeIcon icon={faCalendarDays} />
                    {formatDate(report.created_at)}
                </span>

            </div>

            {/* Location */}
            <p className="compact-report-location">
                <FontAwesomeIcon icon={faLocationDot} />
                {report.location}
            </p>

            {/* Description */}
            <p className="compact-report-description">
                {report.description}
            </p>

            {/* Report Actions */}
            <div className="compact-report-actions">

                {/* Priority */}
                <span className={`report-priority priority-${report.priority}`}>
                    <FontAwesomeIcon
                        icon={report.priority === "urgent"
                            ? faTriangleExclamation
                            : faCircleInfo
                        }
                    />
                    {priorityLabels[report.priority] || report.priority}
                </span>

                {/* View Details */}
                <button
                    type="button"
                    className="view-details-bttn"
                    onClick={() => onViewDetails?.(report)}
                >
                    <FontAwesomeIcon icon={faEye} />
                    View Details
                </button>

            </div>

        </article>
    );
}
