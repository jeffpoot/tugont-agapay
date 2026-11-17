
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faClock,
    faTriangleExclamation,
    faCircleInfo,
    faCalendarDays,
    faEye
} from "@fortawesome/free-solid-svg-icons";

export default function AssignedReportCard({ report, onViewDetails }) {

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

    const isAssigned = Boolean(report.assigned_official);

    return (
        <article className="assigned-report-card">

            {/* Assignment Header */}
            <div className={`assigned-report-header ${isAssigned ? "assigned" : "unassigned"}`}>
                {isAssigned
                    ? `ASSIGNED TO | BRGY. ${report.assigned_official}`
                    : "UNASSIGNED"
                }
            </div>

            {/* Report Information */}
            <div className="assigned-report-content">

                {/* Status and Priority */}
                <div className="assigned-report-labels">

                    <span className={`report-status status-${report.status}`}>
                        <FontAwesomeIcon
                            icon={faClock}
                        />
                        {statusLabels[report.status] || report.status}
                    </span>

                    <span className={`report-priority priority-${report.priority}`}>
                        <FontAwesomeIcon
                            icon={report.priority === "urgent"
                                ? faTriangleExclamation
                                : faCircleInfo
                            }
                        />
                        {priorityLabels[report.priority] || report.priority}
                    </span>

                </div>

                {/* Report Title */}
                <h2>{report.title}</h2>

                {/* Submission Date */}
                <p className="assigned-report-date">
                    <FontAwesomeIcon icon={faCalendarDays} />
                    {formatDate(report.created_at)}
                </p>

                {/* View Details Button */}
                <div className="assigned-report-actions">

                    <button
                        type="button"
                        className="view-details-bttn"
                        onClick={() => onViewDetails?.(report)}
                    >
                        <FontAwesomeIcon icon={faEye} />
                        View Details
                    </button>

                </div>

            </div>

        </article>
    );
}
