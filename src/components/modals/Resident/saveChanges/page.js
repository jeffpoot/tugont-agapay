
"use client";

export default function SaveChangesModal({
    isOpen,
    loading,
    onCancel,
    onConfirm
}) {
    if (!isOpen) return null;

    return (
        <div className="report-confirm-overlay">
            <div className="report-confirm-modal save-report-modal">

                <div className="save-report-header">
                    <span className="save-report-icon">▣</span>
                    <h3>Save Changes</h3>
                </div>

                <p className="save-report-subtitle">
                    Confirm your changes before proceeding.
                </p>

                <p className="save-report-message">
                    Are you sure you want to save the changes made to
                    this report? Your updated information will be
                    saved and reflected in the report.
                </p>

                <div className="save-report-actions">

                    <button
                        type="button"
                        className="save-report-cancel-bttn"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="save-report-confirm-bttn"
                        onClick={onConfirm}
                        disabled={loading}
                    >
                        {loading ? "Saving..." : "Save Changes"}
                    </button>

                </div>

            </div>
        </div>
    );
}
