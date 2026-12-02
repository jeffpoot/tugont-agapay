"use client";

import ResidentConfirmDialog from
    "@/components/modals/Resident/ResidentConfirmDialog";

/* =========================================================
   DISCARD REPORT CREATION MODAL
   ========================================================= */

export default function DiscardCreationModal({
    isOpen = false,
    loading = false,
    onCancel,
    onConfirm
}) {
    if (!isOpen) return null;

    return (
        <ResidentConfirmDialog
            variant="discard-creation-modal"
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

                    <div className="discard-creation-header">

                        <span
                            className="discard-creation-icon"
                            aria-hidden="true"
                        >
                            i
                        </span>

                        <h3 id={titleId}>
                            Discard Report
                        </h3>

                    </div>

                    {/* MODAL SUBTITLE */}

                    <p className="discard-creation-subtitle">

                        Discard your unfinished report?

                    </p>

                    {/* CONFIRMATION MESSAGE */}

                    <p
                        id={descriptionId}
                        className="discard-creation-message"
                    >

                        Are you sure you want to discard
                        this report? All unsaved information
                        entered in this report will be lost
                        and cannot be recovered.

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

                    <div className="discard-creation-actions">

                        <button
                            type="button"
                            className="discard-creation-cancel-bttn"
                            onClick={() =>
                                runAction(onCancel)
                            }
                            disabled={busy}
                            autoFocus
                        >

                            Cancel

                        </button>

                        <button
                            type="button"
                            className="discard-creation-confirm-bttn"
                            onClick={() =>
                                runAction(onConfirm)
                            }
                            disabled={busy}
                        >

                            {busy
                                ? "Please wait..."
                                : "Discard"}

                        </button>

                    </div>

                </>

            )}

        </ResidentConfirmDialog>
    );
}