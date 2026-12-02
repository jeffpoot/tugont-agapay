"use client";

import ResidentConfirmDialog from
    "@/components/modals/Resident/ResidentConfirmDialog";

/* =========================================================
   CANCEL SUBMITTED REPORT MODAL
   ========================================================= */

export default function CancelReportModal({
    isOpen,
    loading = false,
    onKeep,
    onConfirm
}) {
    if (!isOpen) return null;

    return (
        <ResidentConfirmDialog
            variant="cancel-report-modal"
            loading={loading}
            onDismiss={onKeep}
        >

            {({
                titleId,
                descriptionId,
                busy,
                error,
                runAction
            }) => (

                <>

                    {/* MODAL HEADER */}

                    <div className="cancel-report-header">

                        <span
                            className="cancel-report-icon"
                            aria-hidden="true"
                        >
                            !
                        </span>

                        <h3 id={titleId}>
                            Cancel Report
                        </h3>

                    </div>

                    {/* CONFIRMATION SUBTITLE */}

                    <p className="cancel-report-subtitle">
                        Confirm report cancellation before proceeding.
                    </p>

                    {/* CONFIRMATION MESSAGE */}

                    <p
                        id={descriptionId}
                        className="cancel-report-message"
                    >
                        Are you sure you want to cancel this report?
                        It will be archived and will no longer be processed.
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

                    {/* MODAL ACTIONS */}

                    <div className="cancel-report-actions">

                        <button
                            type="button"
                            className="cancel-report-keep-bttn"
                            onClick={() => runAction(onKeep)}
                            disabled={busy}
                            autoFocus
                        >
                            Keep Report
                        </button>

                        <button
                            type="button"
                            className="cancel-report-confirm-bttn"
                            onClick={() => runAction(onConfirm)}
                            disabled={busy}
                        >
                            {busy
                                ? "Cancelling..."
                                : "Cancel Report"}
                        </button>

                    </div>

                </>

            )}

        </ResidentConfirmDialog>
    );
}