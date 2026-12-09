"use client";

import { useId } from "react";

import {
    faIdCard,
    faCircleCheck,
    faCircleXmark
} from "@fortawesome/free-solid-svg-icons";

import {
    CreateCaseDialog
} from "@/components/modals/Admin/CreateCase/CaseDiscard/page";

/* =========================================================
   BARANGAY ID REVIEW DIALOGS
   ========================================================= */

export default function BarangayIdReviewDialogs({
    decision,
    rejectionReason = "",
    onReasonChange,
    reviewing = false,
    imageViewed = false,
    error = "",
    notice = "",
    status,
    onCancel,
    onConfirm,
    onRefresh,
    onDismissNotice
}) {
    const reasonId = useId();

    const isDecision =
        decision === "verified" ||
        decision === "rejected";

    const isRejection =
        decision === "rejected";

    const canConfirm =
        imageViewed &&
        !reviewing &&
        !error &&
        (
            !isRejection ||
            Boolean(rejectionReason.trim())
        );

    /* =====================================================
       CONFIRM / REJECT BARANGAY ID
       ===================================================== */

    if (isDecision) {
        return (
            <CreateCaseDialog
                key={`id-review-${decision}`}
                title={
                    isRejection
                        ? "Reject Proof of Residency"
                        : "Confirm Residency"
                }
                description={
                    isRejection
                        ? "Provide the reason for rejecting this proof of residency. The resident can submit a new supporting document."
                        : "Confirm that you have reviewed the submitted Proof of Residency and that the resident meets the verification requirements."
                }
                icon={
                    isRejection
                        ? faCircleXmark
                        : faIdCard
                }
                tone={
                    isRejection
                        ? "danger"
                        : "success"
                }
                busy={reviewing}
                onClose={onCancel}
            >

                {/* Rejection reason */}

                {isRejection && (
                    <div className="barangay-id-dialog-fields">

                        <label
                            className="admin-action-label"
                            htmlFor={reasonId}
                        >
                            Rejection reason (required)
                        </label>

                        <textarea
                            id={reasonId}
                            value={rejectionReason}
                            onChange={event =>
                                onReasonChange(event.target.value)
                            }
                            placeholder="Explain why the proof of residency could not be verified..."
                            maxLength={1000}
                            required
                            disabled={reviewing}
                            rows={4}
                        />

                        <small className="barangay-id-character-count">
                            {rejectionReason.length}/1000 characters
                        </small>

                    </div>
                )}

                {/* Error feedback */}

                {error && (
                    <div
                        className="admin-action-error"
                        role="alert"
                    >
                        {error}

                        <small>
                            Refresh the verification status
                            before retrying.
                        </small>
                    </div>
                )}

                {/* Dialog actions */}

                <div className="admin-action-footer">

                    <button
                        type="button"
                        className="admin-action-btn"
                        data-tone="secondary"
                        onClick={onCancel}
                        disabled={reviewing}
                        autoFocus
                    >
                        Cancel
                    </button>

                    {error ? (

                        <button
                            type="button"
                            className="admin-action-btn"
                            data-tone="primary"
                            onClick={onRefresh}
                            disabled={reviewing}
                        >
                            Refresh Status
                        </button>

                    ) : (

                        <button
                            type="button"
                            className="admin-action-btn"
                            data-tone={
                                isRejection
                                    ? "danger"
                                    : "success"
                            }
                            onClick={onConfirm}
                            disabled={!canConfirm}
                        >
                            {reviewing
                                ? "Saving..."
                                : isRejection
                                    ? "Reject Document"
                                    : "Confirm ID"}
                        </button>

                    )}

                </div>

            </CreateCaseDialog>
        );
    }

    /* =====================================================
       VERIFICATION SUCCESS
       ===================================================== */

    if (!notice || reviewing) return null;

    return (
        <CreateCaseDialog
            key="id-review-result"
            title={
                status === "rejected"
                    ? "Proof of Residency Rejected"
                    : "Residency Verified"
            }
            description={notice}
            icon={faCircleCheck}
            tone="success"
            onClose={onDismissNotice}
        >

            <div className="admin-action-footer">

                <button
                    type="button"
                    className="admin-action-btn"
                    data-tone="success"
                    onClick={onDismissNotice}
                    autoFocus
                >
                    Okay
                </button>

            </div>

        </CreateCaseDialog>
    );
}