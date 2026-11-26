"use client";

export default function DiscardChangesModal({
    isOpen,
    loading,
    onCancel,
    onConfirm
}) {
    if (!isOpen) return null;

    return (
        <div className="report-confirm-overlay">
            <div className="report-confirm-modal discard-report-modal">

                <div className="discard-report-header">
                    <span className="discard-report-icon">!</span>
                    <h3>Discard Changes</h3>
                </div>

                <p className="discard-report-subtitle">
                    Confirm your changes before proceeding.
                </p>

                <p className="discard-report-message">
                    Are you sure you want to discard your changes? Any unsaved edits will be lost.
                </p>

                <div className="discard-report-actions">

                    <button
                        type="button"
                        className="discard-report-cancel-bttn"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="discard-report-confirm-bttn"
                        onClick={onConfirm}
                        disabled={loading}
                    >
                        {loading ? "Discarding..." : "Discard"}
                    </button>

                </div>

            </div>
        </div>
    );
}