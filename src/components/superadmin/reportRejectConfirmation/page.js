
"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faCircleCheck
} from "@fortawesome/free-solid-svg-icons";

export default function ReportRejectConfirmation({
    onClose
}) {

    return (

        <div className="report-reject-confirmation-overlay">

            <div
                className="report-reject-confirmation-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="report-return-success-title"
            >

                {/* Success Icon */}

                <div className="report-reject-confirmation-icon">

                    <FontAwesomeIcon
                        icon={faCircleCheck}
                    />

                </div>


                {/* Success Message */}

                <div className="report-reject-confirmation-message">

                    <h2 id="report-return-success-title">

                        Report Returned Successfully

                    </h2>

                    <p>

                        The submission has been returned to
                        the assigned Barangay Official for
                        further review and correction.

                    </p>

                    <p>

                        The report remains In Progress.
                        The assigned official has been
                        notified of your feedback.

                    </p>

                </div>


                {/* Modal Action */}

                <div className="report-reject-confirmation-actions">

                    <button
                        type="button"
                        onClick={onClose}
                    >

                        Okay

                    </button>

                </div>

            </div>

        </div>

    );
}
