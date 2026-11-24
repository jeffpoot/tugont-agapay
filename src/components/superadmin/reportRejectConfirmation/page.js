
export default function ReportRejectConfirmation({ onClose }) {
    return (
        <div className="reject-confirmation-overlay">

            <div className="reject-confirmation-modal">

                {/* Modal Header */}
                <div className="reject-confirmation-header">

                    <h2>Report Has Been Rejected</h2>

                </div>


                {/* Modal Message */}
                <div className="reject-confirmation-message">

                    <p>
                        The report has been rejected successfully.
                        The submitter will be notified of the decision
                        and the reason for rejection.
                    </p>

                </div>


                {/* Modal Actions */}
                <div className="reject-confirmation-actions">

                    <button
                        type="button"
                    >
                        Okay
                    </button>

                </div>

            </div>

        </div>
    );
}
