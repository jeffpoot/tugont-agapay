
"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faEye,
    faSpinner,
    faClock,
    faCircleCheck,
    faCircleXmark
} from "@fortawesome/free-solid-svg-icons";

const STATUS_LABELS = {
    pending: "PENDING",
    in_progress: "IN PROGRESS",
    resolved: "RESOLVED",
    rejected: "REJECTED"
};

const STATUS_ICONS = {
    pending: faClock,
    in_progress: faSpinner,
    resolved: faCircleCheck,
    rejected: faCircleXmark
};

const TYPE_LABELS = {
    community_complaint: "Community Complaint",
    disaster_report: "Disaster Report"
};

function formatDate(value) {
    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleDateString("en-PH", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "Asia/Manila"
    });
}

function formatTime(value) {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return date.toLocaleTimeString("en-PH", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Manila"
    });
}

export default function ReportRow({
    report,
    onViewDetails,
    isSelected = false,
    hideAction = false
}) {
    if (!report) return null;

    const statusIcon = STATUS_ICONS[report.status];

    function handleSelect() {
        onViewDetails?.(report);
    }

    return (
        <tr
            className={`manage-report-row ${
                isSelected ? "selected" : ""
            }`}
            onClick={hideAction ? handleSelect : undefined}
            tabIndex={hideAction ? 0 : undefined}
            onKeyDown={event => {
                if (
                    hideAction &&
                    ["Enter", " "].includes(event.key)
                ) {
                    event.preventDefault();
                    handleSelect();
                }
            }}
        >

            {/* Report Number */}
            <td className="manage-report-number">

                {report.report_number != null
                    ? String(report.report_number).padStart(3, "0")
                    : "—"}

            </td>

            {/* Report Title */}
            <td className="manage-report-title">

                {report.title || "Untitled Report"}

            </td>

            {/* Resident Name */}
            <td className="manage-report-resident">

                {report.resident_name || "Unknown Resident"}

            </td>

            {/* Report Type */}
            <td className="manage-report-type">

                <span
                    className={`report-type-label type-${report.report_type}`}
                >

                    {TYPE_LABELS[report.report_type] ||
                        report.report_type ||
                        "Unknown"}

                </span>

            </td>

            {/* Report Status */}
            <td className="manage-report-status">

                <span
                    className={`report-status status-${report.status}`}
                >

                    {statusIcon && (
                        <FontAwesomeIcon icon={statusIcon} />
                    )}

                    {STATUS_LABELS[report.status] ||
                        report.status}

                </span>

            </td>

            {/* Report Date */}
            <td className="manage-report-date">

                <span>
                    {formatDate(report.created_at)}
                </span>

                <span>
                    {formatTime(report.created_at)}
                </span>

            </td>

            {/* Report Action */}
            {!hideAction && (

                <td className="manage-report-action">

                    <button
                        type="button"
                        className="manage-report-view-bttn"
                        onClick={event => {
                            event.stopPropagation();
                            handleSelect();
                        }}
                    >

                        <FontAwesomeIcon icon={faEye} />

                        View Details

                    </button>

                </td>

            )}

        </tr>
    );
}
