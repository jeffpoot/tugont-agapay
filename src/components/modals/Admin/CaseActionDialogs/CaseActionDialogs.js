"use client";

import {
    useEffect,
    useId,
    useRef,
    useState
} from "react";

import useScrollLock from "@/hooks/useScrollLock";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faFileCircleCheck,
    faCircleCheck,
    faCircleXmark,
    faTriangleExclamation,
    faRotateLeft,
    faClipboardCheck,
    faUpload,
    faFile,
    faLightbulb,
    faXmark
} from "@fortawesome/free-solid-svg-icons";

/* =========================================================
   CONFIRMATION CONFIGURATION
   ========================================================= */

const CONFIRMATIONS = {
    accept: {
        title: "Accept Case",
        description:
            "Are you sure you want to accept this case? It will be assigned to you, and you will be responsible for managing its progress.",
        button: "Accept Case",
        icon: faClipboardCheck,
        tone: "primary"
    },

    withdraw: {
        title: "Withdraw Case",
        description:
            "Are you sure you want to withdraw your assignment from this case? The report will return to Pending and become available to other barangay officials.",
        button: "Withdraw",
        icon: faRotateLeft,
        tone: "warning"
    }
};

/* =========================================================
   SUCCESS AND ERROR CONFIGURATION
   ========================================================= */

const NOTICES = {
    accepted: {
        title: "Case Accepted",
        description:
            "The case has been successfully assigned to you. You can now manage its progress through Current Cases.",
        icon: faCircleCheck,
        tone: "success"
    },

    withdrawn: {
        title: "Case Withdrawn",
        description:
            "Your assignment has been successfully withdrawn. The case is now available for reassignment.",
        icon: faCircleCheck,
        tone: "success"
    },

    resolution: {
        title: "Resolution Submitted",
        description:
            "Your resolution has been successfully submitted and is awaiting Super Admin approval. The report will remain In Progress until approved.",
        icon: faCircleCheck,
        tone: "success"
    },

    rejection: {
        title: "Rejection Request Submitted",
        description:
            "Your rejection request has been successfully submitted and is awaiting Super Admin approval. The report will remain In Progress until approved.",
        icon: faCircleCheck,
        tone: "success"
    },

    error: {
        title: "Unable to Complete Action",
        description:
            "The requested action could not be completed. Please try again.",
        icon: faCircleXmark,
        tone: "danger"
    }
};

/* =========================================================
   REJECTION REASONS

   Existing reason values are preserved.
   ========================================================= */

const REJECTION_REASONS = [
    "Duplicate or previously reported complaint",
    "Insufficient information provided",
    "Complaint is outside the barangay's jurisdiction",
    "Report could not be verified",
    "Complaint does not meet the requirements for processing",
    "Issue has already been resolved",
    "Invalid or inappropriate report",
    "Other Reason"
];

/* =========================================================
   FILE ATTACHMENT CONFIGURATION
   ========================================================= */

const MAX_FILE_SIZE = 30 * 1024 * 1024;

const ALLOWED_FILE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf"
];

/* =========================================================
   CASE ACTION DIALOG CONTROLLER
   ========================================================= */

export function useCaseActionDialogs() {

    const [dialog, setDialog] = useState(null);

    const pendingConfirmation = useRef(null);
    const dialogLock = useRef(false);
    const mountedRef = useRef(true);

    /* =====================================================
       CLEANUP
       ===================================================== */

    useEffect(() => {

        mountedRef.current = true;

        return () => {

            mountedRef.current = false;

            if (pendingConfirmation.current) {
                pendingConfirmation.current(false);
                pendingConfirmation.current = null;
            }

            dialogLock.current = false;

        };

    }, []);

    /* =====================================================
       REQUEST CONFIRMATION
       ===================================================== */

    function confirm(action) {

        if (
            !CONFIRMATIONS[action] ||
            dialogLock.current ||
            !mountedRef.current
        ) {
            return Promise.resolve(false);
        }

        dialogLock.current = true;

        return new Promise(resolve => {

            pendingConfirmation.current = resolve;

            setDialog({
                type: "confirmation",
                action
            });

        });
    }

    /* =====================================================
       DISPLAY SUCCESS OR ERROR NOTICE
       ===================================================== */

    function notify(action, description) {

        if (
            !NOTICES[action] ||
            !mountedRef.current
        ) {
            return;
        }

        if (pendingConfirmation.current) {
            pendingConfirmation.current(false);
            pendingConfirmation.current = null;
        }

        dialogLock.current = true;

        setDialog({
            type: "notice",
            action,
            description
        });
    }

    /* =====================================================
       COMPLETE CONFIRMATION
       ===================================================== */

    function respond(confirmed) {

        const resolve = pendingConfirmation.current;

        pendingConfirmation.current = null;
        dialogLock.current = false;

        if (mountedRef.current) {
            setDialog(null);
        }

        resolve?.(Boolean(confirmed));
    }

    /* =====================================================
       CLOSE CURRENT DIALOG
       ===================================================== */

    function dismiss() {

        if (pendingConfirmation.current) {
            respond(false);
            return;
        }

        dialogLock.current = false;

        if (mountedRef.current) {
            setDialog(null);
        }
    }

    return {
        dialog,
        confirm,
        notify,
        respond,
        dismiss
    };
}

/* =========================================================
   SHARED DIALOG SHELL

   Uses the browser's native dialog element for focus
   management and modal interaction isolation.
   ========================================================= */

function ActionDialogShell({
    title,
    description,
    icon,
    tone = "primary",
    wide = false,
    busy = false,
    onClose,
    children
}) {

    const dialogRef = useRef(null);

    const titleId = useId();
    const descriptionId = useId();

    useScrollLock(true);

    /* =====================================================
       OPEN NATIVE MODAL
       ===================================================== */

    useEffect(() => {

        const element = dialogRef.current;

        if (!element) return;

        if (!element.open) {
            element.showModal();
        }

        return () => {

            if (element.open) {
                element.close();
            }

        };

    }, []);

    /* =====================================================
       ESCAPE KEY HANDLING
       ===================================================== */

    function handleCancel(event) {

        event.preventDefault();

        if (!busy) {
            onClose?.();
        }
    }

    return (

        <dialog
            ref={dialogRef}
            className={`admin-action-dialog ${
                wide ? "admin-action-wide" : ""
            }`}
            aria-labelledby={titleId}
            aria-describedby={
                description ? descriptionId : undefined
            }
            aria-busy={busy}
            onCancel={handleCancel}
        >

            {/* Modal Header */}

            <div className="admin-action-heading">

                <div
                    className="admin-action-icon"
                    data-tone={tone}
                    aria-hidden="true"
                >

                    <FontAwesomeIcon icon={icon} />

                </div>

                <div>

                    <h2 id={titleId}>
                        {title}
                    </h2>

                    {description && (

                        <p id={descriptionId}>
                            {description}
                        </p>

                    )}

                </div>

            </div>

            {/* Modal Content */}

            {children}

        </dialog>

    );
}

/* =========================================================
   SHARED ACTION BUTTON
   ========================================================= */

function ActionButton({
    children,
    tone = "primary",
    type = "button",
    disabled = false,
    onClick,
    autoFocus = false
}) {

    return (

        <button
            type={type}
            className="admin-action-btn"
            data-tone={tone}
            disabled={disabled}
            onClick={onClick}
            autoFocus={autoFocus}
        >

            {children}

        </button>

    );
}

/* =========================================================
   CONFIRMATION AND NOTICE RENDERER
   ========================================================= */

export function CaseActionDialog({
    controller
}) {

    const dialog = controller?.dialog;

    if (!dialog) return null;

    const isConfirmation =
        dialog.type === "confirmation";

    const configuration = isConfirmation
        ? CONFIRMATIONS[dialog.action]
        : NOTICES[dialog.action];

    if (!configuration) return null;

    return (

        <ActionDialogShell
            key={`${dialog.type}-${dialog.action}`}
            title={configuration.title}
            description={
                dialog.description ||
                configuration.description
            }
            icon={configuration.icon}
            tone={configuration.tone}
            onClose={controller.dismiss}
        >

            <div className="admin-action-footer">

                {isConfirmation ? (

                    <>

                        {/* Cancel */}

                        <ActionButton
                            tone="secondary"
                            onClick={() =>
                                controller.respond(false)
                            }
                            autoFocus
                        >
                            Cancel
                        </ActionButton>

                        {/* Confirm */}

                        <ActionButton
                            tone={configuration.tone}
                            onClick={() =>
                                controller.respond(true)
                            }
                        >

                            {configuration.button}

                        </ActionButton>

                    </>

                ) : (

                    <ActionButton
                        tone={configuration.tone}
                        onClick={controller.dismiss}
                        autoFocus
                    >
                        Okay
                    </ActionButton>

                )}

            </div>

        </ActionDialogShell>

    );
}

/* =========================================================
   SHARED RESOLUTION AND REJECTION FORM
   ========================================================= */

export function DecisionSubmissionForm({
    mode = "resolution",
    onClose,
    onSubmit,
    loading = false
}) {

    const isResolution = mode === "resolution";

    const [resolutionDetails, setResolutionDetails] =
        useState("");

    const [selectedReason, setSelectedReason] =
        useState("");

    const [additionalDetails, setAdditionalDetails] =
        useState("");

    const [attachedFile, setAttachedFile] =
        useState(null);

    const [isDragging, setIsDragging] =
        useState(false);

    const [submitting, setSubmitting] =
        useState(false);

    const [error, setError] =
        useState("");

    const fileInputRef = useRef(null);
    const submissionLock = useRef(false);

    const detailsId = useId();
    const evidenceId = useId();
    const reasonName = useId();

    const isLoading =
        loading || submitting;

    const isOtherReason =
        selectedReason === "Other Reason";

    /* =====================================================
       VALIDATE FILE ATTACHMENT
       ===================================================== */

    function validateFile(file) {

        if (
            !file ||
            isLoading ||
            submissionLock.current
        ) {
            return;
        }

        setError("");

        if (
            !ALLOWED_FILE_TYPES.includes(file.type)
        ) {

            setError(
                "Invalid file type. Only JPG, PNG, WEBP and PDF files are allowed."
            );

            return;
        }

        if (file.size > MAX_FILE_SIZE) {

            setError(
                "File size must not exceed 30 MB."
            );

            return;
        }

        if (file.size === 0) {

            setError(
                "The selected file is empty."
            );

            return;
        }

        setAttachedFile(file);
    }

    /* =====================================================
       BROWSE FILES
       ===================================================== */

    function handleFileChange(event) {

        const file = event.target.files?.[0];

        if (file) {
            validateFile(file);
        }

        event.target.value = "";
    }

    /* =====================================================
       DRAG AND DROP
       ===================================================== */

    function handleDragOver(event) {

        event.preventDefault();
        event.stopPropagation();

        if (!isLoading) {
            setIsDragging(true);
        }
    }

    function handleDragLeave(event) {

        event.preventDefault();
        event.stopPropagation();

        if (
            !event.currentTarget.contains(
                event.relatedTarget
            )
        ) {
            setIsDragging(false);
        }
    }

    function handleDrop(event) {

        event.preventDefault();
        event.stopPropagation();

        setIsDragging(false);

        if (isLoading) return;

        const files = event.dataTransfer.files;

        if (files.length > 1) {

            setError(
                "Please attach only one supporting file."
            );

            return;
        }

        validateFile(files?.[0]);
    }

    /* =====================================================
       REMOVE ATTACHMENT
       ===================================================== */

    function handleRemoveFile() {

        if (isLoading) return;

        setAttachedFile(null);
        setError("");

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }

    /* =====================================================
       CLOSE FORM
       ===================================================== */

    function handleClose() {

        if (
            isLoading ||
            submissionLock.current
        ) {
            return;
        }

        onClose?.();
    }

    /* =====================================================
       SUBMIT DECISION
       ===================================================== */

    async function handleSubmit(event) {

        event.preventDefault();

        if (
            isLoading ||
            submissionLock.current
        ) {
            return;
        }

        setError("");

        if (
            isResolution &&
            !resolutionDetails.trim()
        ) {

            setError(
                "Please provide the resolution details."
            );

            return;
        }

        if (!isResolution) {

            if (
                !REJECTION_REASONS.includes(
                    selectedReason
                )
            ) {

                setError(
                    "Please select a reason for rejecting this report."
                );

                return;
            }

            if (
                isOtherReason &&
                !additionalDetails.trim()
            ) {

                setError(
                    "Please provide additional details for the rejection."
                );

                return;
            }
        }

        if (typeof onSubmit !== "function") {

            setError(
                "The submission handler is unavailable."
            );

            return;
        }

        submissionLock.current = true;

        setSubmitting(true);

        try {

            if (isResolution) {

                await onSubmit({
                    resolutionDetails:
                        resolutionDetails.trim(),

                    attachedFile
                });

            } else {

                await onSubmit({
                    rejectionReason:
                        selectedReason,

                    additionalDetails:
                        additionalDetails.trim(),

                    attachedFile
                });

            }

            onClose?.();

        } catch (submissionError) {

            setError(
                submissionError?.message ||
                (
                    isResolution
                        ? "Failed to submit the resolution. Please try again."
                        : "Failed to submit the rejection request. Please try again."
                )
            );

        } finally {

            submissionLock.current = false;

            setSubmitting(false);
        }
    }

    /* =====================================================
       FORM INTERFACE
       ===================================================== */

    return (

        <ActionDialogShell
            title={
                isResolution
                    ? "Submit as Resolved"
                    : "Submit Rejection Request"
            }
            description={
                isResolution
                    ? "Provide the resolution details. This report will be reviewed before it is officially marked as resolved."
                    : "Provide a valid reason for rejecting this report. Your request will be reviewed before the report is officially rejected."
            }
            icon={
                isResolution
                    ? faFileCircleCheck
                    : faTriangleExclamation
            }
            tone={
                isResolution
                    ? "primary"
                    : "danger"
            }
            wide
            busy={isLoading}
            onClose={handleClose}
        >

            <form onSubmit={handleSubmit}>

                <div className="admin-action-grid">

                    {/* =====================================
                       LEFT SECTION
                       ===================================== */}

                    <div className="admin-action-fields">

                        {isResolution ? (

                            <>

                                {/* Resolution Details */}

                                <label
                                    htmlFor={detailsId}
                                    className="admin-action-label"
                                >

                                    Resolution Details *

                                </label>

                                <textarea
                                    id={detailsId}
                                    placeholder="Describe how the report was addressed and what actions were taken."
                                    value={resolutionDetails}
                                    disabled={isLoading}
                                    required
                                    onChange={event => {

                                        setResolutionDetails(
                                            event.target.value
                                        );

                                        setError("");

                                    }}
                                />

                                {/* Resolution Tips */}

                                <div className="admin-action-tips">

                                    <strong>

                                        <FontAwesomeIcon
                                            icon={faLightbulb}
                                        />

                                        {" "}Tips

                                    </strong>

                                    <ul>

                                        <li>
                                            Clearly describe the action taken.
                                        </li>

                                        <li>
                                            Include when and where the issue was resolved.
                                        </li>

                                        <li>
                                            Attach supporting evidence when available.
                                        </li>

                                        <li>
                                            Provide accurate and verifiable information.
                                        </li>

                                    </ul>

                                </div>

                            </>

                        ) : (

                            <>

                                {/* Rejection Reasons */}

                                <fieldset
                                    className="admin-action-reasons"
                                    disabled={isLoading}
                                >

                                    <legend>
                                        Reason for Rejection *
                                    </legend>

                                    {REJECTION_REASONS.map(
                                        reason => (

                                            <label
                                                className="admin-action-reason"
                                                key={reason}
                                            >

                                                <input
                                                    type="radio"
                                                    name={reasonName}
                                                    value={reason}
                                                    checked={
                                                        selectedReason ===
                                                        reason
                                                    }
                                                    required
                                                    onChange={() => {

                                                        setSelectedReason(
                                                            reason
                                                        );

                                                        setError("");

                                                    }}
                                                />

                                                <span>
                                                    {reason}
                                                </span>

                                            </label>

                                        )
                                    )}

                                </fieldset>

                                {/* Additional Details */}

                                <label
                                    htmlFor={detailsId}
                                    className="admin-action-label"
                                >

                                    Additional Details

                                    {isOtherReason ? (

                                        " *"

                                    ) : (

                                        <span className="admin-action-optional">
                                            {" "}(Optional)
                                        </span>

                                    )}

                                </label>

                                <textarea
                                    id={detailsId}
                                    placeholder="Provide additional information explaining the rejection."
                                    value={additionalDetails}
                                    required={isOtherReason}
                                    disabled={isLoading}
                                    onChange={event => {

                                        setAdditionalDetails(
                                            event.target.value
                                        );

                                        setError("");

                                    }}
                                />

                            </>

                        )}

                    </div>

                    {/* =====================================
                       RIGHT SECTION — SUPPORTING EVIDENCE
                       ===================================== */}

                    <section
                        className="admin-action-evidence"
                        aria-labelledby={evidenceId}
                    >

                        <div
                            id={evidenceId}
                            className="admin-action-label"
                        >

                            Supporting Evidence

                            <span className="admin-action-optional">
                                {" "}(Optional)
                            </span>

                        </div>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp,.pdf"
                            onChange={handleFileChange}
                            disabled={isLoading}
                            hidden
                        />

                        {/* Upload Area */}

                        <div
                            className="admin-action-drop"
                            data-dragging={isDragging}
                            onDragEnter={handleDragOver}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                        >

                            <FontAwesomeIcon
                                icon={
                                    attachedFile
                                        ? faFile
                                        : faUpload
                                }
                                aria-hidden="true"
                            />

                            {attachedFile ? (

                                <>

                                    <strong>
                                        {attachedFile.name}
                                    </strong>

                                    <small>

                                        {(
                                            attachedFile.size /
                                            (1024 * 1024)
                                        ).toFixed(2)} MB

                                    </small>

                                    <ActionButton
                                        tone="secondary"
                                        disabled={isLoading}
                                        onClick={handleRemoveFile}
                                    >

                                        <FontAwesomeIcon
                                            icon={faXmark}
                                        />

                                        Remove File

                                    </ActionButton>

                                </>

                            ) : (

                                <>

                                    <strong>

                                        {isDragging
                                            ? "Drop File Here"
                                            : "Attach Supporting Evidence"}

                                    </strong>

                                    <p>
                                        Drag and drop a file here
                                    </p>

                                    <ActionButton
                                        disabled={isLoading}
                                        onClick={() =>
                                            fileInputRef.current?.click()
                                        }
                                    >

                                        Browse Files

                                    </ActionButton>

                                    <small>
                                        JPG, PNG, WEBP or PDF
                                    </small>

                                    <small>
                                        Maximum file size: 30 MB
                                    </small>

                                </>

                            )}

                        </div>

                    </section>

                </div>

                {/* =========================================
                   ERROR MESSAGE
                   ========================================= */}

                {error && (

                    <p
                        className="admin-action-error"
                        role="alert"
                    >

                        {error}

                    </p>

                )}

                {/* =========================================
                   FORM ACTIONS
                   ========================================= */}

                <div className="admin-action-footer">

                    <ActionButton
                        tone="secondary"
                        disabled={isLoading}
                        onClick={handleClose}
                    >

                        Cancel

                    </ActionButton>

                    <ActionButton
                        type="submit"
                        tone={
                            isResolution
                                ? "success"
                                : "danger"
                        }
                        disabled={isLoading}
                    >

                        {isLoading
                            ? "Submitting..."
                            : isResolution
                                ? "Submit Resolution"
                                : "Submit Rejection"}

                    </ActionButton>

                </div>

            </form>

        </ActionDialogShell>

    );
}