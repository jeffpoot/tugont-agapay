"use client";

export default function CancelReportModal({ isOpen, loading, onKeep, onConfirm }) {
    if (!isOpen) return null;
    return (
        <div className="report-confirm-overlay">
            <div className="report-confirm-modal cancel-report-modal" role="dialog" aria-modal="true" aria-label="Cancel report">
                <div className="cancel-report-header">
                    <span className="cancel-report-icon">!</span><h3>Cancel Report</h3>
                </div>
                <p className="cancel-report-subtitle">Confirm report cancellation before proceeding.</p>
                <p className="cancel-report-message">Are you sure you want to cancel this report? It will be archived and will no longer be processed.</p>
                <div className="cancel-report-actions">
                    <button type="button" className="cancel-report-keep-bttn" onClick={onKeep} disabled={loading}>Keep Report</button>
                    <button type="button" className="cancel-report-confirm-bttn" onClick={onConfirm} disabled={loading}>{loading ? "Cancelling..." : "Cancel Report"}</button>
                </div>
            </div>
        </div>
    );
}
