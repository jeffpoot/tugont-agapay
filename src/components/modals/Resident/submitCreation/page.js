"use client";

export default function ReportSubmittedModal({
    isOpen,
    onClose
}) {
    if (!isOpen) return null;

    return (
        <div className="report-confirm-overlay">
            <div className="report-confirm-modal report-submitted-modal">

                <div className="report-submitted-header">
                    <span className="report-submitted-icon">
                        ✓
                    </span>

                    <h3>Report Submitted</h3>
                </div>

                <p className="report-submitted-message">
                    Your report has been successfully submitted.
                    You can track its status and view updates in
                    your submitted reports.
                </p>

                <div className="report-submitted-actions">
                    <button
                        type="button"
                        className="report-submitted-okay-bttn"
                        onClick={onClose}
                    >
                        Okay
                    </button>
                </div>

            </div>
        </div>
    );
}