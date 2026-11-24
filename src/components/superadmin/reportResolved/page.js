
export default function ReportResolved({ onCancel, onConfirm }) {
    return (
        <div className="report-resolved-overlay">

            <div className="report-resolved-modal">

                {/* Modal Header */}
                <div className="report-resolved-header">

                    <h2>Mark Report as Resolved?</h2>

                </div>


                {/* Modal Message */}
                <div className="report-resolved-message">

                    <p>
                        Are you sure you want to mark this report as
                        resolved? This will update the report status
                        to indicate that the reported issue has been
                        addressed.
                    </p>

                </div>


                {/* Modal Actions */}
                <div className="report-resolved-actions">

                    <button
                        type="button"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                    >
                        Confirm
                    </button>

                </div>

            </div>

        </div>
    );
}
