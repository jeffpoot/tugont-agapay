"use client";

import ResidentConfirmDialog from
    "@/components/modals/Resident/ResidentConfirmDialog";

/* =========================================================
   SAVE REPORT CHANGES MODAL
   ========================================================= */

export default function SaveChangesModal({
    isOpen,
    loading = false,
    onCancel,
    onConfirm
}) {
    if (!isOpen) return null;

    return (
        <ResidentConfirmDialog
            variant="save-report-modal"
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

                    <div className="save-report-header">

                        <span
                            className="save-report-icon"
                            aria-hidden="true"
                        >
                            ▣
                        </span>

                        <h3 id={titleId}>
                            Save Changes
                        </h3>

                    </div>

                    {/* CONFIRMATION SUBTITLE */}

                    <p className="save-report-subtitle">
                        Confirm your changes before proceeding.
                    </p>

                    {/* CONFIRMATION MESSAGE */}

                    <p
                        id={descriptionId}
                        className="save-report-message"
                    >
                        Are you sure you want to save the changes made to
                        this report? Your updated information will be
                        saved and reflected in the report.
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

                    <div className="save-report-actions">

                        <button
                            type="button"
                            className="save-report-cancel-bttn"
                            onClick={() => runAction(onCancel)}
                            disabled={busy}
                            autoFocus
                        >
                            Cancel
                        </button>

                        <button
                            type="button"
                            className="save-report-confirm-bttn"
                            onClick={() => runAction(onConfirm)}
                            disabled={busy}
                        >
                            {busy
                                ? "Saving..."
                                : "Save Changes"}
                        </button>

                    </div>

                </>

            )}

        </ResidentConfirmDialog>
    );
}