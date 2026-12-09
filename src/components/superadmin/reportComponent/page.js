"use client";

import { getReportReference } from "@/lib/reports/reportSearch";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faEye,
    faSpinner,
    faClock,
    faCircleCheck,
    faCircleXmark,
    faTriangleExclamation
} from "@fortawesome/free-solid-svg-icons";

/* =========================================================
   REPORT STATUS CONFIGURATION
   ========================================================= */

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


/* =========================================================
   DATE FORMATTING
   ========================================================= */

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


/* =========================================================
   REVIEW STATUS INDICATOR
   ========================================================= */

function ReviewIndicator({ report }) {

    if (report.status !== "in_progress") {
        return null;
    }

    if (report.review_status === "pending") {
        return (
            <div className="review-indicator review-indicator--pending">

                <FontAwesomeIcon
                    icon={faClock}
                    aria-hidden="true"
                />

                <span>Awaiting Review</span>

            </div>
        );
    }

    if (report.review_status === "returned") {
        return (
            <div className="review-indicator review-indicator--returned">

                <FontAwesomeIcon
                    icon={faTriangleExclamation}
                    aria-hidden="true"
                />

                <span>Returned for Revision</span>

            </div>
        );
    }

    return null;
}


/* =========================================================
   REPORT TABLE ROW
   ========================================================= */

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

            {/* Report Reference Number */}

            <td className="manage-report-number">

                {getReportReference(report)}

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
                        <FontAwesomeIcon
                            icon={statusIcon}
                            aria-hidden="true"
                        />
                    )}

                    {STATUS_LABELS[report.status] ||
                        report.status}

                </span>

                {/* Official Submission Review Status */}

                <ReviewIndicator report={report} />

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

                        <FontAwesomeIcon
                            icon={faEye}
                            aria-hidden="true"
                        />

                        View Details

                    </button>

                </td>

            )}

        </tr>
    );
}