

export default function RecentReports({ report, onViewDetails, onCancel }) {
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

    return (
        <article className="recent-report-card">

            <div className="recent-report-main">

                <span className={`report-status status-${report.status}`}>
                    {statusLabels[report.status] || report.status}
                </span>

                <div className="recent-report-information">
                    <h2>{report.title}</h2>
                    <p>{report.location}</p>
                    <p className="recent-report-description">
                        {report.description}
                    </p>
                </div>

            </div>

            <div className="recent-report-actions">
                <span>#{report.report_number}</span>
                <span>{formatDate(report.created_at)}</span>

                <button
                    type="button"
                    className="view-details-bttn"
                    onClick={() => onViewDetails?.(report)}
                >
                    View Details
                </button>

                {report.status === "pending" && (
                    <button
                        type="button"
                        className="cancel-report-bttn"
                        onClick={() => onCancel?.(report)}
                    >
                        Cancel
                    </button>
                )}
            </div>

        </article>
    );
}
