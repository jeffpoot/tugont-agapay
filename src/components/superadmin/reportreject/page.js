
"use client";

import { useState } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faCircleExclamation
} from "@fortawesome/free-solid-svg-icons";

export default function ReportReject({
    report,
    recommendedStatus,
    onCancel,
    onConfirm,
    loading = false,
    error = ""
}) {

    const [explanation, setExplanation] = useState("");
    const [validationError, setValidationError] = useState("");

    const submissionType =
        recommendedStatus === "resolved"
            ? "Resolution Submission"
            : "Rejection Request";


    async function handleConfirm(event) {

        event.preventDefault();

        if (loading) return;

        const trimmedExplanation = explanation.trim();

        if (!trimmedExplanation) {

            setValidationError(
                "Please provide a reason for returning this submission."
            );

            return;

        }

        setValidationError("");

        await onConfirm?.(trimmedExplanation);
    }


    return (

        <div className="report-reject-overlay">

            <div
                className="report-reject-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="report-reject-title"
            >

                {/* Modal Header */}

                <div className="report-reject-header">

                    <FontAwesomeIcon
                        icon={faCircleExclamation}
                    />

                    <h2 id="report-reject-title">
                        Reject Report?
                    </h2>

                </div>


                <form onSubmit={handleConfirm}>

                    {/* Modal Message */}

                    <div className="report-reject-message">

                        <p>
                            Are you sure you want to reject this
                            submission? The report will be returned
                            to the assigned Barangay Official for
                            further review and correction.
                        </p>

                        <p>
                            The report will remain In Progress
                            and will not be archived or deleted.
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

                    </div>


                    {/* Return Explanation */}

                    <div className="report-reject-explanation">

                        <label htmlFor="return-explanation">

                            Reason for Returning *

                        </label>

                        <textarea
                            id="return-explanation"
                            className="report-reject-textarea"
                            placeholder="Explain what the Barangay Official needs to review or correct..."
                            value={explanation}
                            onChange={event => {

                                setExplanation(
                                    event.target.value
                                );

                                setValidationError("");

                            }}
                            disabled={loading}
                            rows={5}
                            required
                        />

                    </div>


                    {/* Error Message */}

                    {(validationError || error) && (

                        <p
                            className="report-reject-error"
                            role="alert"
                        >

                            {validationError || error}

                        </p>

                    )}


                    {/* Modal Actions */}

                    <div className="report-reject-actions">

                        <button
                            type="button"
                            onClick={onCancel}
                            disabled={loading}
                        >

                            Cancel

                        </button>

                        <button
                            type="submit"
                            disabled={
                                loading ||
                                !explanation.trim()
                            }
                        >

                            {loading
                                ? "Returning..."
                                : "Reject"}

                        </button>

                    </div>

                </form>

            </div>

        </div>

    );
}
