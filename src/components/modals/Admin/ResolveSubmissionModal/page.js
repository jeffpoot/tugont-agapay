
"use client";

import { useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faFileCircleCheck,
    faFile,
    faLightbulb,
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

export default function ResolveSubmissionModal({
    isOpen,
    onClose,
    onSubmit,
    loading = false,
}){
    const [resolutionDetails, setResolutionDetails] = useState("");
    const [attachedFile, setAttachedFile] = useState(null);
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [isDragging, setIsDragging] = useState(false);

    const fileInputRef = useRef(null);

    if (!isOpen) return null;

    const isLoading = loading || submitting;

    // Reset form
       function resetForm() {
        setResolutionDetails("");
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

    // Validate and attach file
       function validateAndAttachFile(file) {
        if (!file || isLoading) return;

        setError("");

        // Validate file type
        if (!ALLOWED_FILE_TYPES.includes(file.type)) {
            setError("Invalid file type. Only JPG, PNG, WEBP, and PDF are allowed.");
            return;
        }

        // Validate file size
         if (file.size > MAX_FILE_SIZE) {
            setError("File size must not exceed 30 MB.");
            return;
        }

        setAttachedFile(file);

        // Reset the file input so the same file can be selected again
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }

    // Browse button file selection
    function handleFileChange(event) {
        const file = event.target.files?.[0];

        if (!file) return;

        validateAndAttachFile(file);
    }

    // Drag file over upload area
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

        // Avoid removing drag state when moving into child elements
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

    // Remove attachment
    function handleRemoveFile() {
        if (isLoading) return;

        setAttachedFile(null);
        setError("");

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }

    // Submit resolution
    async function handleSubmit(event) {
        event.preventDefault();

        if (isLoading) return;

        // Validate resolution details
        if (!resolutionDetails.trim()) {
            setError("Please provide the resolution details.");
            return;
        }

        setError("");
        setSubmitting(true);

        try {
            await onSubmit?.({
                resolutionDetails: resolutionDetails.trim(),
                attachedFile,
            });

            // Reset after successful submission
            resetForm();

            // Close modal after successful submission
            onClose?.();

        } catch (err) {
            setError(
                err?.message || "Failed to submit resolution. Please try again."
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="resolve-modal-overlay">
            <div
                className="resolve-modal-container"
                role="dialog"
                aria-modal="true"
                aria-labelledby="resolve-modal-title"
            >

                {/* Header */}
                <div className="resolve-modal-header">

                    <FontAwesomeIcon
                        icon={faFileCircleCheck}
                        className="resolve-modal-header-icon"
                    />

                    <div>
                        <h2 id="resolve-modal-title">
                            Submit as Resolved
                        </h2>

                        <p>
                            Are you sure you want to submit this complaint
                            as resolved?
                            <br />
                            Please provide the resolution details. This
                            report will be reviewed before it is officially
                            marked as resolved.
                        </p>
                    </div>

                </div>

                {/* Form */}
                <form onSubmit={handleSubmit}>
                    <div className="resolve-modal-content">

                        {/* Left Section */}
                        <div className="resolve-modal-left">

                            <label
                                className="resolve-modal-section-title"
                                htmlFor="resolution-details"
                            >
                                Resolution Details *
                            </label>

                            <textarea
                                id="resolution-details"
                                className="resolve-modal-textarea"
                                placeholder="Describe how the complaint was addressed and what actions were taken."
                                value={resolutionDetails}
                                onChange={(event) => {
                                    setResolutionDetails(event.target.value);
                                    if (error) setError("");
                                }}
                                disabled={isLoading}
                                required
                            />

                            {/* Tips */}
                            <div className="resolve-modal-tips">

                                <div className="resolve-modal-tips-heading">
                                    <FontAwesomeIcon
                                        icon={faLightbulb}
                                        className="resolve-modal-tips-icon"
                                    />

                                    <strong>Tips:</strong>
                                </div>

                                <div className="resolve-modal-tips-grid">

                                    <div>
                                        <p>
                                            • Clearly describe the action taken.
                                        </p>

                                        <p>
                                            • Include when and where it was resolved.
                                        </p>
                                    </div>

                                    <div>
                                        <p>
                                            • Attach supporting evidence when available.
                                        </p>

                                        <p>
                                            • Provide accurate and verifiable information.
                                        </p>
                                    </div>

                                </div>
                            </div>

                        </div>

                        {/* Right Section - File Upload */}
                        <div className="resolve-modal-right">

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
                                className={`resolve-modal-file-upload ${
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
                                            : "Attach File Here"}
                                </span>
                            </div>

                            {/* Selected File */}
                            {attachedFile && (
                                <button
                                    type="button"
                                    className="resolve-modal-remove-file"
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
                            className="resolve-modal-error"
                            role="alert"
                        >
                            {error}
                        </p>
                    )}

                    {/* Actions */}
                    <div className="resolve-modal-actions">

                        <button
                            type="submit"
                            className="resolve-modal-submit"
                            disabled={isLoading}
                        >
                            {isLoading ? "Submitting..." : "Submit"}
                        </button>

                        <button
                            type="button"
                            className="resolve-modal-cancel"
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
