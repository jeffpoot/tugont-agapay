"use client";

import ResidentConfirmDialog from
    "@/components/modals/Resident/ResidentConfirmDialog";

/* =========================================================
   REPORT SUBMITTED SUCCESS MODAL
   ========================================================= */

export default function ReportSubmittedModal({
    isOpen = false,
    onClose
}) {
    if (!isOpen) return null;

    return (
        <ResidentConfirmDialog
            variant="report-submitted-modal"
            onDismiss={onClose}
        >

            {({
                titleId,
                descriptionId,
                busy,
                error,
                runAction
            }) => (

                <>

                    {/* SUCCESS HEADER */}

                    <div className="report-submitted-header">

                        <span
                            className="report-submitted-icon"
                            aria-hidden="true"
                        >
                            ✓
                        </span>

                        <h3 id={titleId}>
                            Report Submitted
                        </h3>

                    </div>

                    {/* SUCCESS MESSAGE */}

                    <p
                        id={descriptionId}
                        className="report-submitted-message"
                    >

                        Your report has been successfully
                        submitted. You can track its status
                        and view updates in your submitted
                        reports.

                    </p>

                    {/* ERROR FEEDBACK */}

                    {error && (

                        <p
                            className="resident-confirm-error"
                            role="alert"
                        >
                            {error}
                        </p>

                    )}

                    {/* SUCCESS ACTION */}

                    <div className="report-submitted-actions">

                        <button
                            type="button"
                            className="report-submitted-okay-bttn"
                            onClick={() =>
                                runAction(onClose)
                            }
                            disabled={busy}
                            autoFocus
                        >

                            {busy
                                ? "Please wait..."
                                : "Okay"}

                        </button>

                    </div>

                </>

            )}

        </ResidentConfirmDialog>
    );
}