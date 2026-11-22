
"use client";

import { useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faFileCircleCheck,
    faFile,
    faLightbulb,
    faUpload,
    faXmark
} from "@fortawesome/free-solid-svg-icons";

export default function ResolveSubmissionModal({
    isOpen,
    onClose,
    onSubmit,
    loading = false
}) {
    const [resolutionDetails, setResolutionDetails] = useState("");
    const [attachedFile, setAttachedFile] = useState(null);
    const [error, setError] = useState("");

    const fileInputRef = useRef(null);

    if (!isOpen) return null;

    function handleFileChange(event) {
        const file = event.target.files?.[0];

        if (!file) return;

        setAttachedFile(file);
        setError("");
    }

    function handleRemoveFile() {
        setAttachedFile(null);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }

    function handleClose() {
        if (loading) return;

        setResolutionDetails("");
        setAttachedFile(null);
        setError("");

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }

        onClose?.();
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (!resolutionDetails.trim()) {
            setError("Please provide the resolution details.");
            return;
        }

        setError("");

        try {
            await onSubmit?.({
                resolutionDetails: resolutionDetails.trim(),
                attachedFile
            });
        } catch (err) {
            setError(err.message || "Failed to submit resolution.");
        }
    }

    return (
        <div className="resolve-modal-overlay">
            <div className="resolve-modal-container">

                <div className="resolve-modal-header">
                    <FontAwesomeIcon
                        icon={faFileCircleCheck}
                        className="resolve-modal-header-icon"
                    />

                    <div>
                        <h2>Submit as Resolved</h2>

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

                <form onSubmit={handleSubmit}>
                    <div className="resolve-modal-content">

                        <div className="resolve-modal-left">

                            <div className="resolve-modal-section-title">
                                Resolution Details *
                            </div>

                            <textarea
                                className="resolve-modal-textarea"
                                placeholder="Describe how the complaint was addressed and what actions were taken."
                                value={resolutionDetails}
                                onChange={(event) =>
                                    setResolutionDetails(event.target.value)
                                }
                                disabled={loading}
                                required
                            />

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
                                            • Clearly describe the action
                                            taken.
                                        </p>
                                        <p>
                                            • Include when and where it
                                            was resolved.
                                        </p>
                                    </div>

                                    <div>
                                        <p>
                                            • Attach supporting evidence
                                            when available.
                                        </p>
                                        <p>
                                            • Provide accurate and
                                            verifiable information.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="resolve-modal-right">

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp,application/pdf"
                                onChange={handleFileChange}
                                style={{ display: "none" }}
                                disabled={loading}
                            />

                            <div
                                className="resolve-modal-file-upload"
                                role="button"
                                tabIndex={0}
                                onClick={() => {
                                    if (!loading) {
                                        fileInputRef.current?.click();
                                    }
                                }}
                                onKeyDown={(event) => {
                                    if (
                                        event.key === "Enter" ||
                                        event.key === " "
                                    ) {
                                        event.preventDefault();
                                        if (!loading) {
                                            fileInputRef.current?.click();
                                        }
                                    }
                                }}
                            >
                                <FontAwesomeIcon
                                    icon={
                                        attachedFile
                                            ? faFile
                                            : faUpload
                                    }
                                />

                                <span>
                                    {attachedFile
                                        ? attachedFile.name
                                        : "Attach File Here"}
                                </span>
                            </div>

                            {attachedFile && (
                                <button
                                    type="button"
                                    className="resolve-modal-remove-file"
                                    onClick={handleRemoveFile}
                                    disabled={loading}
                                >
                                    <FontAwesomeIcon icon={faXmark} />
                                    Remove File
                                </button>
                            )}
                        </div>
                    </div>

                    {error && (
                        <p className="resolve-modal-error">
                            {error}
                        </p>
                    )}

                    <div className="resolve-modal-actions">
                        <button
                            type="submit"
                            className="resolve-modal-submit"
                            disabled={loading}
                        >
                            {loading ? "Submitting..." : "Submit"}
                        </button>

                        <button
                            type="button"
                            className="resolve-modal-cancel"
                            onClick={handleClose}
                            disabled={loading}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
