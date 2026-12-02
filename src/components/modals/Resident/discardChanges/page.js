"use client";

import ResidentConfirmDialog from
    "@/components/modals/Resident/ResidentConfirmDialog";

/* =========================================================
   DISCARD REPORT CHANGES MODAL
   ========================================================= */

export default function DiscardChangesModal({
    isOpen,
    loading = false,
    onCancel,
    onConfirm
}) {
    if (!isOpen) return null;

    return (
        <ResidentConfirmDialog
            variant="discard-report-modal"
            loading={loading}
            onDismiss={onCancel}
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

                    <div className="discard-report-header">

                        <span
                            className="discard-report-icon"
                            aria-hidden="true"
                        >
                            !
                        </span>

                        <h3 id={titleId}>
                            Discard Changes
                        </h3>

                    </div>

                    {/* CONFIRMATION SUBTITLE */}

                    <p className="discard-report-subtitle">
                        Discard unsaved changes?
                    </p>

                    {/* CONFIRMATION MESSAGE */}

                    <p
                        id={descriptionId}
                        className="discard-report-message"
                    >
                        Your unsaved edits will be lost.
                        Your submitted report and previously saved
                        attachments will remain unchanged.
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

                    <div className="discard-report-actions">

                        <button
                            type="button"
                            className="discard-report-cancel-bttn"
                            onClick={() => runAction(onCancel)}
                            disabled={busy}
                            autoFocus
                        >
                            Keep Editing
                        </button>

                        <button
                            type="button"
                            className="discard-report-confirm-bttn"
                            onClick={() => runAction(onConfirm)}
                            disabled={busy}
                        >
                            {busy
                                ? "Discarding..."
                                : "Discard Changes"}
                        </button>

                    </div>

                </>

            )}

        </ResidentConfirmDialog>
    );
}