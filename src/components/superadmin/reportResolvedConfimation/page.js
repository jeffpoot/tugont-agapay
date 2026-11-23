
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCheck } from "@fortawesome/free-solid-svg-icons";

export default function ReportResolvedConfirmation() {
    return (
        <div className="resolved-confirmation-overlay">

            <div className="resolved-confirmation-modal">

                {/* Modal Header */}
                <div className="resolved-confirmation-header">

                    <FontAwesomeIcon icon={faCheck} />

                    <h2>Report Resolved Successfully</h2>

                </div>


                {/* Modal Message */}
                <div className="resolved-confirmation-message">

                    <p>
                        The report has been marked as resolved successfully.
                        The submitter will be notified of the resolution.
                    </p>

                </div>


                {/* Modal Actions */}
                <div className="resolved-confirmation-actions">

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
