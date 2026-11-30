"use client";

export default function DiscardChangesModal({ isOpen, loading, onCancel, onConfirm }) {
    if (!isOpen) return null;
    return (
        <div className="report-confirm-overlay">
            <div className="report-confirm-modal discard-report-modal" role="dialog" aria-modal="true" aria-label="Discard changes">
                <div className="discard-report-header">
                    <span className="discard-report-icon">!</span><h3>Discard Changes</h3>
                </div>
                <p className="discard-report-subtitle">Discard unsaved changes?</p>
                <p className="discard-report-message">Your unsaved edits will be lost. Your submitted report and previously saved attachments will remain unchanged.</p>
                <div className="discard-report-actions">
                    <button type="button" className="discard-report-cancel-bttn" onClick={onCancel} disabled={loading}>Keep Editing</button>
                    <button type="button" className="discard-report-confirm-bttn" onClick={onConfirm} disabled={loading}>Discard Changes</button>
                </div>
            </div>
        </div>
    );
}
