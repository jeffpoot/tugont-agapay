import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faClock,
    faSpinner,
    faCircleCheck,
    faCircleXmark,
    faCircleInfo,
    faCalendarDays,
    faEye
} from "@fortawesome/free-solid-svg-icons";

import ReportPriority from "@/components/reports/ReportPriority/page";

/* ============================================================
   STATUS CONFIGURATION
   ============================================================ */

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
    resolved: faCircleCheck
};

const statusClasses = {
    pending: "status-pending",
    in_progress: "status-progress",
    rejected: "status-rejected",
    resolved: "status-resolved"
};

const statusColors = {
    pending: {
        color: "#d98a1f",
        background: "#fff4e0",
        border: "#f2c987"
    },

    in_progress: {
        color: "#3b6fd4",
        background: "#e9f0fe",
        border: "#b4c9f3"
    },

    rejected: {
        color: "#d93a3a",
        background: "#fdeaea",
        border: "#f2b0b0"
    },

    resolved: {
        color: "#6FA984",
        background: "#eaf5ee",
        border: "#a8dcbc"
    }
};

/* ============================================================
   FORMAT DATE
   ============================================================ */

function formatDate(date) {

    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "N/A";
    }

    return parsedDate.toLocaleDateString("en-PH", {
        month: "2-digit",
        day: "2-digit",
        year: "numeric"
    });

}

/* ============================================================
   NORMALIZE VALUES
   ============================================================ */

function normalizeValue(value) {

    return String(value || "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

}

/* ============================================================
   CASES MODAL / REPORT CARD
   ============================================================ */

export default function CasesModal({
    report,
    onViewDetails
}) {

    if (!report) return null;

    /* ========================================================
       REPORT STATUS
       ======================================================== */

    const status = normalizeValue(report.status);

    const priority = normalizeValue(report.priority);

    const currentStatusColors = statusColors[status] || {
        color: "#6b7673",
        background: "#f3f4f6",
        border: "#d9dedd"
    };

    /* ========================================================
       ASSIGNMENT INFORMATION
       ======================================================== */

    const isAssigned = Boolean(
        report.assigned_official_id ||
        report.is_assigned ||
        report.assigned_official
    );

    const assignedOfficial =
        report.assigned_official || "Official";

    /* ========================================================
       REPORT CARD INTERFACE
       ======================================================== */

    return (

        <article className="assigned-report-card">

            {/* Assignment Header */}

            <div
                className={`assigned-report-header ${
                    isAssigned ? "assigned" : "unassigned"
                }`}
            >

                {isAssigned
                    ? `ASSIGNED TO | BRGY. ${assignedOfficial}`
                    : "UNASSIGNED"}

            </div>

            {/* Report Content */}

            <div className="assigned-report-content">

                {/* Status and Priority Labels */}

                <div className="assigned-report-labels">

                    {/* Report Status */}

                    <span
                        className={`report-status status-pill status-${status} ${
                            statusClasses[status] || ""
                        }`}
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "4px 12px",
                            borderRadius: "999px",
                            color: currentStatusColors.color,
                            backgroundColor:
                                currentStatusColors.background,
                            border:
                                `1px solid ${currentStatusColors.border}`,
                            fontSize: "11px",
                            fontWeight: 600,
                            textTransform: "uppercase"
                        }}
                    >

                        <FontAwesomeIcon
                            icon={
                                statusIcons[status] ||
                                faCircleInfo
                            }
                            style={{
                                color: currentStatusColors.color,
                                width: "13px",
                                height: "13px"
                            }}
                        />

                        {statusLabels[status] ||
                            report.status ||
                            "Unknown"}

                    </span>

                    {/* Centralized Report Priority */}

                    <ReportPriority
                        priority={priority || undefined}
                        category={report.category}
                    />

                </div>

                {/* Report Title */}

                <h2>
                    {report.title || "Untitled Report"}
                </h2>

                {/* Report Date */}

                <p className="assigned-report-date">

                    <FontAwesomeIcon icon={faCalendarDays} />

                    {formatDate(report.created_at)}

                </p>

                {/* Report Actions */}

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