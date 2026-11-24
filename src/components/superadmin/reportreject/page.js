
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleExclamation } from "@fortawesome/free-solid-svg-icons";

export default function ReportReject() {
    return (
        <div className="report-reject-overlay">

            <div className="report-reject-modal">

                {/* Modal Header */}
                <div className="report-reject-header">

                    <FontAwesomeIcon icon={faCircleExclamation} />

                    <h2>Reject Report?</h2>

                </div>


                {/* Modal Message */}
                <div className="report-reject-message">

                    <p>
                        Are you sure you want to reject this report? 
                        Once rejected, the report will be permanently 
                        closed and cannot proceed with further processing.
                    </p>

                </div>


                {/* Modal Actions */}
                <div className="report-reject-actions">

                    <button
                        type="button"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                    >
                        Reject
                    </button>

                </div>

            </div>

        </div>
    );
}
