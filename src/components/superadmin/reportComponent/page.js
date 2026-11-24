

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faEye,
    faSpinner
} from "@fortawesome/free-solid-svg-icons";

export default function ReportRow({ report, onViewDetails }) {

    const statusLabels = {
        pending: "PENDING",
        in_progress: "IN PROGRESS",
        resolved: "RESOLVED",
        rejected: "REJECTED"
    };

    return (
        <tr className="manage-report-row">

            {/* Report Number */}
            <td className="manage-report-number">
                {report.report_number}
            </td>

            {/* Report Title */}
            <td className="manage-report-title">
                {report.title}
            </td>

            {/* Resident Name */}
            <td className="manage-report-resident">
                {report.resident_name}
            </td>

            {/* Report Type */}
            <td className="manage-report-type">
                <span className={`report-type-label type-${report.type}`}>
                    {report.type}
                </span>
            </td>

            {/* Report Status */}
            <td className="manage-report-status">
                <span className={`report-status status-${report.status}`}>
                    {report.status === "in_progress" && (
                        <FontAwesomeIcon icon={faSpinner} />
                    )}

                    {statusLabels[report.status] || report.status}
                </span>
            </td>

            {/* Date and Time */}
            <td className="manage-report-date">
                <span>{report.date}</span>
                <span>{report.time}</span>
            </td>

            {/* View Details */}
            <td className="manage-report-action">
                <button
                    type="button"
                    className="manage-report-view-bttn"
                    onClick={() => onViewDetails?.(report)}
                >
                    <FontAwesomeIcon icon={faEye} />
                    View Details
                </button>
            </td>

        </tr>
    );
}
