"use client";

import { useRef, useState } from "react";

import ReviewDialog from
    "@/components/superadmin/ReviewDialog/ReviewDialog";

/* =========================================================
   APPROVE OFFICIAL SUBMISSION
   ========================================================= */

export default function ReportResolved({
    report,
    recommendedStatus,
    onCancel,
    onConfirm,
    loading = false,
    error = ""
}) {
    const submitLock = useRef(false);

    const [submitting, setSubmitting] =
        useState(false);

    const [localError, setLocalError] =
        useState("");

    /* =====================================================
       RECOMMENDATION VALIDATION
       ===================================================== */

    const isResolution =
        recommendedStatus === "resolved";

    const isRejection =
        recommendedStatus === "rejected";

    const isValidRecommendation =
        isResolution || isRejection;

    const isBusy =
        loading || submitting;

    const canApprove =
        Boolean(report?.id) &&
        report?.status === "in_progress" &&
        !report?.archived_at &&
        isValidRecommendation &&
        typeof onConfirm === "function";

    /* =====================================================
       DYNAMIC MODAL CONTENT
       ===================================================== */

    const modalTitle = isResolution

        ? "Approve Resolution?"

        : isRejection

            ? "Approve Rejection?"

            : "Approve Submission?";

    const submissionType = isResolution

        ? "Resolution Submission"

        : isRejection

            ? "Rejection Request"

            : "Unknown Submission";

    const finalStatusLabel = isResolution

        ? "Resolved"

        : isRejection

            ? "Rejected"

            : "Unknown";

    const confirmationMessage = isResolution

        ? "Are you sure you want to approve the Barangay Official's resolution submission?"

        : isRejection

            ? "Are you sure you want to approve the Barangay Official's rejection request?"

            : "No valid official recommendation was found.";

    const confirmButtonLabel = isResolution

        ? "Approve Resolution"

        : isRejection

            ? "Approve Rejection"

            : "Approve Submission";

    const loadingButtonLabel = isResolution

        ? "Approving Resolution..."

        : isRejection

            ? "Approving Rejection..."

            : "Approving...";

    /* =====================================================
       CANCEL APPROVAL
       ===================================================== */

    function handleCancel() {
        if (
            isBusy ||
            submitLock.current
        ) {
            return;
        }

        onCancel?.();
    }

    /* =====================================================
       CONFIRM APPROVAL

       The parent reports page remains responsible
       for executing the finalize_report RPC.
       ===================================================== */

    async function handleConfirm() {
        if (
            isBusy ||
            submitLock.current ||
            !canApprove
        ) {
            return;
        }

        submitLock.current = true;

        setSubmitting(true);
        setLocalError("");

        try {
            await onConfirm();

        } catch (err) {
            setLocalError(
                err?.message ||
                "Unable to approve the official's submission."
            );

        } finally {
            submitLock.current = false;

            setSubmitting(false);
        }
    }

    /* =====================================================
       MODAL INTERFACE
       ===================================================== */

    return (
        <ReviewDialog
            variant="report-resolved"
            title={modalTitle}
            loading={isBusy}
            onClose={handleCancel}
        >

            {({ titleId }) => (

                <>

                    {/* =====================================
                       MODAL HEADER
                       ===================================== */}

                    <div className="report-resolved-header">

                        <h2 id={titleId}>
                            {modalTitle}
                        </h2>

                    </div>

                    {/* =====================================
                       MODAL MESSAGE
                       ===================================== */}

                    <div className="report-resolved-message">

                        <p>
                            {confirmationMessage}
                        </p>

                        {/* Report Title */}

                        {report?.title && (

                            <p>

                                <strong>
                                    {report.title}
                                </strong>

                            </p>

                        )}

                        {/* Report Number */}

                        {report?.report_number != null && (

                            <p>

                                <strong>
                                    Report No.:{" "}
                                </strong>

                                #{
                                    String(report.report_number)
                                        .padStart(3, "0")
                                }

                            </p>

                        )}

                        {/* Submission Type */}

                        <p>

                            <strong>
                                Submission Type:{" "}
                            </strong>

                            {submissionType}

                        </p>

                        {/* Final Status */}

                        <p>

                            <strong>
                                Final Report Status:{" "}
                            </strong>

                            {finalStatusLabel}

                        </p>

                        {/* Resolution Approval */}

                        {isResolution && (

                            <p>

                                Approving this resolution
                                submission will officially
                                mark the report as Resolved.

                            </p>

                        )}

                        {/* Rejection Approval */}

                        {isRejection && (

                            <p>

                                Approving this rejection
                                request will officially mark
                                the report as Rejected based
                                on the reason provided by the
                                Barangay Official.

                            </p>

                        )}

                        {/* Invalid Recommendation */}

                        {!canApprove && (

                            <p
                                className="report-resolved-error"
                                role="alert"
                            >

                                No eligible submission is
                                available for approval.

                            </p>

                        )}

                    </div>

                    {/* =====================================
                       ERROR FEEDBACK
                       ===================================== */}

                    {(error || localError) && (

                        <p
                            className="report-resolved-error"
                            role="alert"
                        >

                            {error || localError}

                        </p>

                    )}

                    {/* =====================================
                       LOADING FEEDBACK
                       ===================================== */}

                    {isBusy && (

                        <span
                            role="status"
                            style={{
                                position: "absolute",
                                width: "1px",
                                height: "1px",
                                overflow: "hidden",
                                clipPath: "inset(50%)"
                            }}
                        >
                            {loadingButtonLabel}
                        </span>

                    )}

                    {/* =====================================
                       MODAL ACTIONS
                       ===================================== */}

                    <div className="report-resolved-actions">

                        <button
                            type="button"
                            onClick={handleCancel}
                            disabled={isBusy}
                            autoFocus
                        >

                            Cancel

                        </button>

                        <button
                            type="button"
                            onClick={handleConfirm}
                            disabled={
                                isBusy ||
                                !canApprove
                            }
                        >

                            {isBusy

                                ? loadingButtonLabel

                                : confirmButtonLabel}

                        </button>

                    </div>

                </>

            )}

        </ReviewDialog>
    );
}