"use client";

import {
    useId,
    useRef,
    useState
} from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faCircleExclamation
} from "@fortawesome/free-solid-svg-icons";

import ReviewDialog from
    "@/components/superadmin/ReviewDialog/ReviewDialog";

/* =========================================================
   RETURN SUBMISSION FOR REVISION
   ========================================================= */

export default function ReportReject({
    report,
    recommendedStatus,
    onCancel,
    onConfirm,
    loading = false,
    error = ""
}) {
    const explanationId = useId();
    const submitLock = useRef(false);

    const [explanation, setExplanation] =
        useState("");

    const [validationError, setValidationError] =
        useState("");

    const [localError, setLocalError] =
        useState("");

    const [submitting, setSubmitting] =
        useState(false);

    /* =====================================================
       SUBMISSION VALIDATION
       ===================================================== */

    const isResolution =
        recommendedStatus === "resolved";

    const isRejection =
        recommendedStatus === "rejected";

    const isValidRecommendation =
        isResolution || isRejection;

    const isBusy =
        loading || submitting;

    const canReturn =
        Boolean(report?.id) &&
        report?.status === "in_progress" &&
        !report?.archived_at &&
        isValidRecommendation &&
        typeof onConfirm === "function";

    /* =====================================================
       DYNAMIC SUBMISSION INFORMATION
       ===================================================== */

    const submissionType = isResolution

        ? "Resolution Submission"

        : isRejection

            ? "Rejection Request"

            : "Unknown Submission";

    const confirmationMessage = isResolution

        ? "Are you sure you want to return the Barangay Official's resolution submission for further review and correction?"

        : isRejection

            ? "Are you sure you want to return the Barangay Official's rejection request for further review and correction?"

            : "No eligible official submission was found.";

    const displayedError =
        validationError ||
        error ||
        localError;

    /* =====================================================
       CANCEL RETURN REQUEST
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
       UPDATE EXPLANATION
       ===================================================== */

    function handleExplanationChange(event) {
        setExplanation(
            event.target.value
        );

        setValidationError("");
        setLocalError("");
    }

    /* =====================================================
       CONFIRM RETURN FOR REVISION

       The parent page remains responsible for calling
       the existing return_report_submission RPC.
       ===================================================== */

    async function handleConfirm(event) {
        event.preventDefault();

        if (
            isBusy ||
            submitLock.current ||
            !canReturn
        ) {
            return;
        }

        const trimmedExplanation =
            explanation.trim();

        if (!trimmedExplanation) {
            setValidationError(
                "Please provide a reason for returning this submission."
            );

            return;
        }

        submitLock.current = true;

        setSubmitting(true);
        setValidationError("");
        setLocalError("");

        try {

            await onConfirm(
                trimmedExplanation
            );

        } catch (err) {

            setLocalError(
                err?.message ||
                "Unable to return the official's submission."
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
            variant="report-reject"
            title="Return for Revision?"
            loading={isBusy}
            onClose={handleCancel}
        >

            {({ titleId }) => (

                <>

                    {/* =====================================
                       MODAL HEADER
                       ===================================== */}

                    <div className="report-reject-header">

                        <FontAwesomeIcon
                            icon={faCircleExclamation}
                            aria-hidden="true"
                        />

                        <h2 id={titleId}>

                            Return for Revision?

                        </h2>

                    </div>

                    <form
                        onSubmit={handleConfirm}
                        aria-busy={isBusy}
                    >

                        {/* =================================
                           MODAL MESSAGE
                           ================================= */}

                        <div className="report-reject-message">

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
                                        String(
                                            report.report_number
                                        ).padStart(3, "0")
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

                            {/* Retained Report Status */}

                            <p>

                                <strong>
                                    Report Status:{" "}
                                </strong>

                                {canReturn
                                    ? "In Progress"
                                    : report?.status || "Unknown"}

                            </p>

                            {/* Return Notice */}

                            <p>

                                Returning this submission
                                will keep the report In
                                Progress. The assigned
                                Barangay Official must
                                address the provided feedback
                                before resubmitting it for
                                approval.

                            </p>

                            {/* Invalid Submission */}

                            {!canReturn && (

                                <p
                                    className="report-reject-error"
                                    role="alert"
                                >

                                    No eligible submission
                                    is available to return.

                                </p>

                            )}

                        </div>

                        {/* =================================
                           RETURN EXPLANATION
                           ================================= */}

                        <div className="report-reject-explanation">

                            <label htmlFor={explanationId}>

                                Reason for Returning *

                            </label>

                            <textarea
                                id={explanationId}

                                className="report-reject-textarea"

                                placeholder="Explain what the Barangay Official needs to review or correct..."

                                value={explanation}

                                onChange={
                                    handleExplanationChange
                                }

                                disabled={
                                    isBusy ||
                                    !canReturn
                                }

                                aria-invalid={
                                    Boolean(validationError)
                                }

                                rows={5}

                                required
                            />

                        </div>

                        {/* =================================
                           ERROR FEEDBACK
                           ================================= */}

                        {displayedError && (

                            <p
                                className="report-reject-error"
                                role="alert"
                            >

                                {displayedError}

                            </p>

                        )}

                        {/* =================================
                           LOADING ANNOUNCEMENT
                           ================================= */}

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

                                Returning submission...

                            </span>

                        )}

                        {/* =================================
                           MODAL ACTIONS
                           ================================= */}

                        <div className="report-reject-actions">

                            <button
                                type="button"

                                onClick={handleCancel}

                                disabled={isBusy}

                                autoFocus
                            >

                                Cancel

                            </button>

                            <button
                                type="submit"

                                disabled={
                                    isBusy ||
                                    !canReturn ||
                                    !explanation.trim()
                                }
                            >

                                {isBusy

                                    ? "Returning..."

                                    : "Return for Revision"}

                            </button>

                        </div>

                    </form>

                </>

            )}

        </ReviewDialog>
    );
}