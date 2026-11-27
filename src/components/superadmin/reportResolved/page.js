
"use client";

export default function ReportResolved({
    report,
    recommendedStatus,
    onCancel,
    onConfirm,
    loading = false,
    error = ""
}) {

    const isResolution =
        recommendedStatus === "resolved";

    const isRejection =
        recommendedStatus === "rejected";

    const isValidRecommendation =
        isResolution || isRejection;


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


    return (

        <div className="report-resolved-overlay">

            <div
                className="report-resolved-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="report-resolved-title"
            >

                {/* Modal Header */}

                <div className="report-resolved-header">

                    <h2 id="report-resolved-title">

                        Confirm Report?

                    </h2>

                </div>


                {/* Modal Message */}

                <div className="report-resolved-message">

                    <p>

                        Are you sure you want to approve
                        the Barangay Official's submitted
                        decision?

                    </p>

                    {report?.title && (

                        <p>

                            <strong>{report.title}</strong>

                        </p>

                    )}

                    <p>

                        <strong>Submission Type: </strong>

                        {submissionType}

                    </p>

                    <p>

                        <strong>Final Report Status: </strong>

                        {finalStatusLabel}

                    </p>


                    {isResolution && (

                        <p>

                            Approving this submission will
                            officially mark the report as
                            Resolved and notify the resident.

                        </p>

                    )}


                    {isRejection && (

                        <p>

                            Approving this submission will
                            officially mark the report as
                            Rejected based on the reason
                            provided by the Barangay Official.

                        </p>

                    )}


                    {!isValidRecommendation && (

                        <p className="report-resolved-error">

                            No valid official recommendation
                            was found.

                        </p>

                    )}

                </div>


                {/* Error Message */}

                {error && (

                    <p
                        className="report-resolved-error"
                        role="alert"
                    >

                        {error}

                    </p>

                )}


                {/* Modal Actions */}

                <div className="report-resolved-actions">

                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={loading}
                    >

                        Cancel

                    </button>

                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={
                            loading ||
                            !isValidRecommendation
                        }
                    >

                        {loading
                            ? "Confirming..."
                            : "Confirm"}

                    </button>

                </div>

            </div>

        </div>

    );
}
