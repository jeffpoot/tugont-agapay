"use client";

export default function ReportResolved({
    report,
    recommendedStatus,
    onCancel,
    onConfirm,
    loading = false,
    error = ""
}) {

    /* ============================================================
       RECOMMENDED REPORT STATUS
       ============================================================ */

    const isResolution =
        recommendedStatus === "resolved";

    const isRejection =
        recommendedStatus === "rejected";

    const isValidRecommendation =
        isResolution || isRejection;


    /* ============================================================
       DYNAMIC MODAL TITLE
       ============================================================ */

    const modalTitle = isResolution
        ? "Approve Resolution?"
        : isRejection
            ? "Approve Rejection?"
            : "Approve Submission?";


    /* ============================================================
       SUBMISSION TYPE
       ============================================================ */

    const submissionType = isResolution
        ? "Resolution Submission"
        : isRejection
            ? "Rejection Request"
            : "Unknown Submission";


    /* ============================================================
       FINAL REPORT STATUS
       ============================================================ */

    const finalStatusLabel = isResolution
        ? "Resolved"
        : isRejection
            ? "Rejected"
            : "Unknown";


    /* ============================================================
       DYNAMIC CONFIRMATION MESSAGE
       ============================================================ */

    const confirmationMessage = isResolution
        ? "Are you sure you want to approve the Barangay Official's resolution submission?"
        : isRejection
            ? "Are you sure you want to approve the Barangay Official's rejection request?"
            : "No valid official recommendation was found.";


    /* ============================================================
       DYNAMIC APPROVAL BUTTON
       ============================================================ */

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


    /* ============================================================
       MODAL INTERFACE
       ============================================================ */

    return (

        <div className="report-resolved-overlay">

            <div
                className="report-resolved-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="report-resolved-title"
            >

                {/* =============================================
                    MODAL HEADER
                    ============================================= */}

                <div className="report-resolved-header">

                    <h2 id="report-resolved-title">

                        {modalTitle}

                    </h2>

                </div>


                {/* =============================================
                    MODAL MESSAGE
                    ============================================= */}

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


                    {/* Submission Type */}

                    <p>

                        <strong>
                            Submission Type:{" "}
                        </strong>

                        {submissionType}

                    </p>


                    {/* Final Report Status */}

                    <p>

                        <strong>
                            Final Report Status:{" "}
                        </strong>

                        {finalStatusLabel}

                    </p>


                    {/* =========================================
                        RESOLUTION APPROVAL MESSAGE
                        ========================================= */}

                    {isResolution && (

                        <p>

                            Approving this resolution submission
                            will officially mark the report as
                            Resolved and notify the resident.

                        </p>

                    )}


                    {/* =========================================
                        REJECTION APPROVAL MESSAGE
                        ========================================= */}

                    {isRejection && (

                        <p>

                            Approving this rejection request
                            will officially mark the report as
                            Rejected based on the reason
                            provided by the Barangay Official.

                        </p>

                    )}


                    {/* =========================================
                        INVALID RECOMMENDATION
                        ========================================= */}

                    {!isValidRecommendation && (

                        <p className="report-resolved-error">

                            No eligible resolution or rejection
                            submission is available for approval.

                        </p>

                    )}

                </div>


                {/* =============================================
                    ERROR MESSAGE
                    ============================================= */}

                {error && (

                    <p
                        className="report-resolved-error"
                        role="alert"
                    >

                        {error}

                    </p>

                )}


                {/* =============================================
                    MODAL ACTIONS
                    ============================================= */}

                <div className="report-resolved-actions">

                    {/* Cancel Button */}

                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                    >

                        Cancel

                    </button>


                    {/* Dynamic Approval Button */}

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={
                            loading ||
                            !isValidRecommendation
                        }
                    >

                        {loading
                            ? loadingButtonLabel
                            : confirmButtonLabel}

                    </button>

                </div>

            </div>

        </div>

    );
}