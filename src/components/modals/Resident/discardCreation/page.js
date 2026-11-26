"use client";

export default function DiscardCreationModal({
    isOpen,
    onCancel,
    onConfirm
}) {
    if (!isOpen) return null;

    return (
        <div className="report-confirm-overlay">
            <div className="report-confirm-modal discard-creation-modal">

                <div className="discard-creation-header">
                    <span className="discard-creation-icon">i</span>
                    <h3>Discard Report</h3>
                </div>

                <p className="discard-creation-subtitle">
                    Confirm your changes before proceeding.
                </p>

                <p className="discard-creation-message">
                    Are you sure you want to discard this report?
                    All information entered in this report will be
                    permanently lost and cannot be recovered.
                </p>

                <div className="discard-creation-actions">

                    <button
                        type="button"
                        className="discard-creation-cancel-bttn"
                        onClick={onCancel}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="discard-creation-confirm-bttn"
                        onClick={onConfirm}
                    >
                        Discard
                    </button>

                </div>

            </div>
        </div>
    );
}