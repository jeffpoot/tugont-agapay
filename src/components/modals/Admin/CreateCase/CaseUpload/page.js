"use client";

import {
    faFloppyDisk,
    faTriangleExclamation
} from "@fortawesome/free-solid-svg-icons";

import {
    CreateCaseDialog
} from "@/components/modals/Admin/CreateCase/CaseDiscard/page";

/* =========================================================
   CASE UPLOAD SUCCESS / PARTIAL SUCCESS MODAL
   ========================================================= */

export default function CaseUpload({
    isOpen = false,
    message = "",
    warning = "",
    onClose,
    onOverview
}) {
    if (!isOpen) return null;

    const hasWarning = Boolean(warning);

    function handleClose() {
        if (hasWarning) {
            onOverview?.();
        } else {
            onClose?.();
        }
    }

    return (
        <CreateCaseDialog
            title={
                hasWarning
                    ? "Case Created with Warning"
                    : "Case Uploaded"
            }
            description={
                message ||
                "The case has been successfully uploaded. The information has been saved and is ready for processing."
            }
            icon={
                hasWarning
                    ? faTriangleExclamation
                    : faFloppyDisk
            }
            tone={
                hasWarning
                    ? "warning"
                    : "success"
            }
            onClose={handleClose}
        >

            {/* Partial upload warning */}

            {hasWarning && (
                <p
                    className="create-case-dialog-warning"
                    role="alert"
                >
                    {warning}
                </p>
            )}

            {/* Modal actions */}

            <div className="admin-action-footer">

                {!hasWarning && (
                    <button
                        type="button"
                        className="admin-action-btn"
                        data-tone="secondary"
                        onClick={onOverview}
                    >
                        Return to Overview
                    </button>
                )}

                <button
                    type="button"
                    className="admin-action-btn"
                    data-tone={
                        hasWarning
                            ? "warning"
                            : "success"
                    }
                    onClick={handleClose}
                    autoFocus
                >
                    {hasWarning
                        ? "Return to Overview"
                        : "Okay"}
                </button>

            </div>

        </CreateCaseDialog>
    );
}