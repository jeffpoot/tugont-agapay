"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faCircleCheck
} from "@fortawesome/free-solid-svg-icons";

import ReviewDialog from "./ReviewDialog";

/* =========================================================
   SUCCESS MODAL CONFIGURATION
   ========================================================= */

const successConfigurations = {

    resolved: {
        title: "Resolution Approved",

        message:
            "The Barangay Official's resolution submission has been successfully approved.",

        status: "resolved",

        statusLabel: "Resolved",

        description:
            "The report is now officially resolved."
    },

    rejected: {
        title: "Rejection Approved",

        message:
            "The Barangay Official's rejection request has been successfully approved.",

        status: "rejected",

        statusLabel: "Rejected",

        description:
            "The report is now officially rejected."
    },

    returned: {
        title: "Submission Returned",

        message:
            "The submission has been successfully returned to the assigned Barangay Official for further review and correction.",

        status: "in_progress",

        statusLabel: "In Progress",

        description:
            "The Barangay Official must address the provided feedback before resubmitting."
    }
};

/* =========================================================
   SHARED REVIEW SUCCESS DIALOG
   ========================================================= */

export default function ReviewSuccessDialog({
    result,
    onClose
}) {
    const configuration =
        successConfigurations[result];

    if (!configuration) return null;

    const variant =
        result === "returned"

            ? "report-reject-confirmation"

            : "report-resolved-confirmation";

    /* =====================================================
       CLOSE SUCCESS MODAL
       ===================================================== */

    function handleClose() {
        onClose?.();
    }

    /* =====================================================
       MODAL INTERFACE
       ===================================================== */

    return (
        <ReviewDialog
            variant={variant}
            title={configuration.title}
            onClose={handleClose}
        >

            {({ titleId }) => (

                <>

                    {/* =====================================
                       SUCCESS ICON
                       ===================================== */}

                    <div className={`${variant}-icon`}>

                        <FontAwesomeIcon
                            icon={faCircleCheck}
                            aria-hidden="true"
                        />

                    </div>

                    {/* =====================================
                       SUCCESS MESSAGE
                       ===================================== */}

                    <div className={`${variant}-message`}>

                        <h2 id={titleId}>

                            {configuration.title}

                        </h2>

                        <p>

                            {configuration.message}

                        </p>

                        <p>

                            {configuration.description}

                        </p>

                        {/* Final Report Status */}

                        <p
                            className="review-success-status"
                            data-status={configuration.status}
                        >

                            Report Status:{" "}

                            <strong>

                                {configuration.statusLabel}

                            </strong>

                        </p>

                    </div>

                    {/* =====================================
                       MODAL ACTION
                       ===================================== */}

                    <div className={`${variant}-actions`}>

                        <button
                            type="button"
                            onClick={handleClose}
                            autoFocus
                        >

                            Okay

                        </button>

                    </div>

                </>

            )}

        </ReviewDialog>
    );
}