
"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faCircleCheck
} from "@fortawesome/free-solid-svg-icons";

export default function ReportResolvedConfirmation({
    finalStatus,
    onClose
}) {

    const isResolution =
        finalStatus === "resolved";

    const isRejection =
        finalStatus === "rejected";


    const title = isResolution

        ? "Report Resolved Successfully"

        : isRejection

            ? "Report Has Been Rejected"

            : "Submission Approved Successfully";


    const message = isResolution

        ? "The Barangay Official's resolution submission has been approved. The report is now officially resolved."

        : isRejection

            ? "The Barangay Official's rejection request has been approved. The report is now officially rejected."

            : "The Barangay Official's submission has been successfully approved.";


    return (

        <div className="report-resolved-confirmation-overlay">

            <div
                className="report-resolved-confirmation-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="report-approval-success-title"
            >

                {/* Success Icon */}

                <div className="report-resolved-confirmation-icon">

                    <FontAwesomeIcon
                        icon={faCircleCheck}
                    />

                </div>


                {/* Success Message */}

                <div className="report-resolved-confirmation-message">

                    <h2 id="report-approval-success-title">

                        {title}

                    </h2>

                    <p>

                        {message}

                    </p>

                    <p>

                        A notification has been recorded
                        for the resident, if applicable.

                    </p>

                </div>


                {/* Modal Action */}

                <div className="report-resolved-confirmation-actions">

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
