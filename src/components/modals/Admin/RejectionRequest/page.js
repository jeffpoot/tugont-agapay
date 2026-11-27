
"use client";

import "@/app/style/admin.css";
import { useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faTriangleExclamation,
    faFile,
    faUpload,
    faXmark,
} from "@fortawesome/free-solid-svg-icons";

const MAX_FILE_SIZE = 30 * 1024 * 1024; // 30 MB
const ALLOWED_FILE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf",
];

const REJECTION_REASONS = [
    "Duplicate or previously reported complaint",
    "Insufficient information provided",
    "Complaint is outside the barangay's jurisdiction",
    "Report could not be verified",
    "Complaint does not meet the requirements for processing",
    "Issue has already been resolved",
    "Invalid or inappropriate report",
    "Other Reason",
];

export default function RejectionRequest({
    isOpen,
    onClose,
    onSubmit,
    loading = false,
}){
    const [selectedReason, setSelectedReason] = useState("");
    const [additionalDetails, setAdditionalDetails] = useState("");
    const [attachedFile, setAttachedFile] = useState(null);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [isDragging, setIsDragging] = useState(false);

    const fileInputRef = useRef(null);

    if (!isOpen) return null;

    const isLoading = loading || submitting;
    const isOtherReason = selectedReason === "Other Reason";

    // Reset form
    function resetForm() {
        setSelectedReason("");
        setAdditionalDetails("");
        setAttachedFile(null);
        setError("");
        setIsDragging(false);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }

    // Close modal
    function handleClose() {
        if (isLoading) return;

        resetForm();
        onClose?.();
    }

    // Select rejection reason
    function handleReasonChange(reason) {
        if (isLoading) return;

        setSelectedReason(reason);
        setError("");
    }

    // Validate and attach file
    function validateAndAttachFile(file) {
        if (!file || isLoading) return;

        setError("");

        // Validate file type
        if (!ALLOWED_FILE_TYPES.includes(file.type)) {
            setError(
                "Invalid file type. Only JPG, PNG, WEBP, and PDF are allowed."
            );
            return;
        }

        // Validate file size
         if (file.size > MAX_FILE_SIZE) {
            setError("File size must not exceed 30 MB.");
            return;
        }

        setAttachedFile(file);

        // Reset input so the same file can be selected again
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }

    // Browse for file
    function handleFileChange(event) {
        const file = event.target.files?.[0];

        if (!file) return;

        validateAndAttachFile(file);
    }

    // Drag file into upload area
    function handleDragEnter(event) {
        event.preventDefault();
        event.stopPropagation();

        if (isLoading) return;

        setIsDragging(true);
    }

    // Allow file to be dropped
    function handleDragOver(event) {
        event.preventDefault();
        event.stopPropagation();

        if (isLoading) return;

        setIsDragging(true);
    }

    // File leaves upload area
    function handleDragLeave(event) {
        event.preventDefault();
        event.stopPropagation();

        // Prevent drag state from resetting when entering child elements
        if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsDragging(false);
        }
    }

    // Receive dropped file
    function handleDrop(event) {
        event.preventDefault();
        event.stopPropagation();

        setIsDragging(false);

        if (isLoading) return;

        const file = event.dataTransfer.files?.[0];

        if (!file) return;

        validateAndAttachFile(file);
    }

    // Remove attached file
    function handleRemoveFile() {
        if (isLoading) return;

        setAttachedFile(null);
        setError("");

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }

    // Confirm rejection request
    async function handleSubmit(event) {
        event.preventDefault();

        if (isLoading) return;

        // Validate rejection reason
        if (!selectedReason) {
            setError("Please select a reason for rejecting this complaint.");
            return;
        }

        // Require details when Other Reason is selected
        if (isOtherReason && !additionalDetails.trim()) {
            setError("Please provide additional details for the rejection.");
            return;
        }

        setError("");
        setSubmitting(true);

        try {
            await onSubmit?.({
                rejectionReason: selectedReason,
                additionalDetails: additionalDetails.trim(),
                attachedFile,
            });

            // Reset after successful submission
            resetForm();

            // Close modal
            onClose?.();

        } catch (err) {
            setError(
                err?.message || "Failed to submit rejection request. Please try again."
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="rejection-modal-overlay">
            <div
                className="rejection-modal-container"
                role="dialog"
                aria-modal="true"
                aria-labelledby="rejection-modal-title"
            >

                {/* Header */}
                <div className="rejection-modal-header">

                    <FontAwesomeIcon
                        icon={faTriangleExclamation}
                        className="rejection-modal-header-icon"
                    />

                    <div>
                        <h2 id="rejection-modal-title">
                            Submit Rejection Request
                        </h2>

                        <p>
                            Are you sure you want to reject this complaint?
                            <br />
                            Please provide a reason for the rejection.
                        </p>
                    </div>

                </div>

                {/* Form */}
                <form onSubmit={handleSubmit}>
                    <div className="rejection-modal-content">

                        {/* Left Section - Rejection Reason */}
                        <div className="rejection-modal-left">

                            <label className="rejection-modal-section-title">
                                Reason for Rejection *
                            </label>

                            {/* Rejection Reasons */}
                            <div className="rejection-modal-reasons">

                                {REJECTION_REASONS.map((reason, index) => (
                                    <label
                                        key={index}
                                        className="rejection-modal-reason-option"
                                    >
                                        <input
                                            type="radio"
                                            name="rejection-reason"
                                            value={reason}
                                            checked={selectedReason === reason}
                                            onChange={() =>
                                                handleReasonChange(reason)
                                            }
                                            disabled={isLoading}
                                        />

                                        <span>{reason}</span>
                                    </label>
                                ))}

                            </div>

                            {/* Additional Details */}
                            <textarea
                                className="rejection-modal-textarea"
                                placeholder="Please provide additional details..."
                                value={additionalDetails}
                                onChange={(event) => {
                                    setAdditionalDetails(event.target.value);
                                    if (error) setError("");
                                }}
                                disabled={isLoading}
                            />

                        </div>

                        {/* Right Section - File Upload */}
                        <div className="rejection-modal-right">

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp,.pdf"
                                onChange={handleFileChange}
                                hidden
                                disabled={isLoading}
                            />

                            {/* File Upload Area */}
                            <div
                                className={`rejection-modal-file-upload ${
                                    isDragging ? "dragging" : ""
                                }`}
                                role="button"
                                tabIndex={isLoading ? -1 : 0}
                                aria-label="Attach supporting evidence"
                                onClick={() => {
                                    if (!isLoading) {
                                        fileInputRef.current?.click();
                                    }
                                }}
                                onKeyDown={(event) => {
                                    if (
                                        event.key === "Enter" ||
                                        event.key === " "
                                    ) {
                                        event.preventDefault();

                                        if (!isLoading) {
                                            fileInputRef.current?.click();
                                        }
                                    }
                                }}
                                onDragEnter={handleDragEnter}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                            >
                                <FontAwesomeIcon
                                    icon={attachedFile ? faFile : faUpload}
                                />

                                <span>
                                    {attachedFile
                                        ? attachedFile.name
                                        : isDragging
                                            ? "Drop File Here"
                                            : "Drag and drop files here, or click to upload"}
                                </span>
                            </div>

                            {/* Remove File */}
                            {attachedFile && (
                                <button
                                    type="button"
                                    className="rejection-modal-remove-file"
                                    onClick={handleRemoveFile}
                                    disabled={isLoading}
                                >
                                    <FontAwesomeIcon icon={faXmark} />
                                    Remove File
                                </button>
                            )}

                        </div>

                    </div>

                    {/* Error */}
                    {error && (
                        <p
                            className="rejection-modal-error"
                            role="alert"
                        >
                            {error}
                        </p>
                    )}

                    {/* Actions */}
                    <div className="rejection-modal-actions">

                        <button
                            type="submit"
                            className="rejection-modal-confirm"
                            disabled={isLoading}
                        >
                            {isLoading ? "Submitting..." : "Confirm"}
                        </button>

                        <button
                            type="button"
                            className="rejection-modal-cancel"
                            onClick={handleClose}
                            disabled={isLoading}
                        >
                            Cancel
                        </button>

                    </div>

                </form>

            </div>
        </div>
    );
}
