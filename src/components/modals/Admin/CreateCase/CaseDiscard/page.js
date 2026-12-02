"use client";

import { useEffect, useId, useRef } from "react";
import useScrollLock from "@/hooks/useScrollLock";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faCircleInfo,
    faCloudArrowUp
} from "@fortawesome/free-solid-svg-icons";

/* =========================================================
   SHARED CREATE CASE DIALOG
   ========================================================= */

export function CreateCaseDialog({
    title,
    description,
    icon,
    tone = "primary",
    busy = false,
    onClose,
    children
}) {
    const dialogRef = useRef(null);

    const titleId = useId();
    const descriptionId = useId();

    useScrollLock(true);

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) return;

        const previousFocus = document.activeElement;

        if (!dialog.open) {
            dialog.showModal();
        }

        return () => {
            if (dialog.open) {
                dialog.close();
            }

            if (
                previousFocus instanceof HTMLElement &&
                previousFocus.isConnected
            ) {
                previousFocus.focus();
            }
        };
    }, []);

    return (
        <dialog
            ref={dialogRef}
            className="admin-action-dialog"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            aria-busy={busy}
            onCancel={event => {
                event.preventDefault();
                event.stopPropagation();

                if (!busy) {
                    onClose?.();
                }
            }}
            onClick={event => event.stopPropagation()}
        >
            <div className="admin-action-heading">

                <div
                    className="admin-action-icon"
                    data-tone={tone}
                    aria-hidden="true"
                >
                    <FontAwesomeIcon icon={icon} />
                </div>

                <div>
                    <h2 id={titleId}>{title}</h2>

                    <p id={descriptionId}>
                        {description}
                    </p>
                </div>

            </div>

            {children}

        </dialog>
    );
}

/* =========================================================
   DISCARD CASE CONFIRMATION
   ========================================================= */

export default function CaseDiscard({
    isOpen = false,
    onCancel,
    onConfirm,
    loading = false
}) {
    const confirmedRef = useRef(false);

    useEffect(() => {
        if (isOpen) {
            confirmedRef.current = false;
        }
    }, [isOpen]);

    if (!isOpen) return null;

    function handleCancel(event) {
        event.preventDefault();
        event.stopPropagation();

        if (loading) return;

        onCancel?.();
    }

    function handleConfirm(event) {
        event.preventDefault();
        event.stopPropagation();

        if (
            loading ||
            confirmedRef.current
        ) {
            return;
        }

        confirmedRef.current = true;

        onConfirm?.();
    }

    return (
        <CreateCaseDialog
            title="Discard Case"
            description="Are you sure you want to discard this case? All unsaved changes will be permanently lost and cannot be recovered."
            icon={faCircleInfo}
            tone="danger"
            busy={loading}
            onClose={onCancel}
        >
            <div className="admin-action-footer">

                <button
                    type="button"
                    className="admin-action-btn"
                    data-tone="secondary"
                    onClick={handleCancel}
                    disabled={loading}
                    autoFocus
                >
                    Cancel
                </button>

                <button
                    type="button"
                    className="admin-action-btn"
                    data-tone="danger"
                    onClick={handleConfirm}
                    disabled={loading}
                >
                    Discard
                </button>

            </div>
        </CreateCaseDialog>
    );
}

/* =========================================================
   UPLOAD CASE CONFIRMATION
   ========================================================= */

export function ConfirmCaseUpload({
    isOpen,
    onCancel,
    onConfirm,
    loading = false
}) {
    if (!isOpen) return null;

    return (
        <CreateCaseDialog
            title="Upload Case"
            description="Are you sure you want to submit this case? Please ensure that the report information and resident details are accurate before proceeding."
            icon={faCloudArrowUp}
            tone="primary"
            busy={loading}
            onClose={onCancel}
        >
            <div className="admin-action-footer">

                <button
                    type="button"
                    className="admin-action-btn"
                    data-tone="secondary"
                    onClick={onCancel}
                    disabled={loading}
                    autoFocus
                >
                    Cancel
                </button>

                <button
                    type="button"
                    className="admin-action-btn"
                    data-tone="success"
                    onClick={onConfirm}
                    disabled={loading}
                >
                    {loading
                        ? "Uploading..."
                        : "Confirm Upload"}
                </button>

            </div>
        </CreateCaseDialog>
    );
}