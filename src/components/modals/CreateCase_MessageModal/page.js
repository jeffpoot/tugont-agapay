"use client";

import { useEffect, useRef, useId } from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleCheck, faTriangleExclamation } from "@fortawesome/free-solid-svg-icons";

export default function CreateCaseMessageModal({
    isOpen, message, warning = "", onClose, onOverview
}) {
    const dialogRef = useRef(null);
    const titleId = useId();
    const messageId = useId();

    useEffect(() => {
        if (!isOpen) return;
        const dialog = dialogRef.current;
        const previousFocus = document.activeElement;
        if (!dialog) return;
        dialog.showModal();
        const oldOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            if (dialog.open) dialog.close();
            document.body.style.overflow = oldOverflow;
            if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
                previousFocus.focus();
            }
        };
    }, [isOpen]);

    if (!isOpen || typeof document === "undefined") return null;

    return createPortal(
        <dialog
            ref={dialogRef}
            className="CreateCaseMessageModal-dialog"
            aria-labelledby={titleId}
            aria-describedby={messageId}
            onCancel={event => {
                event.preventDefault();
                if (!warning) onClose?.();
            }}
        >
            <div className={`CreateCaseMessageModal-icon ${warning ? "warning" : ""}`}>
                <FontAwesomeIcon icon={warning ? faTriangleExclamation : faCircleCheck} />
            </div>
            <h2 id={titleId}>{warning ? "Case Created with Warning" : "Case Created Successfully!"}</h2>
            <div id={messageId}>
                <p>{message}</p>
                {warning && <p className="CreateCaseMessageModal-warning">{warning}</p>}
            </div>
            <div className="CreateCaseMessageModal-actions">
                {!warning && <button type="button" className="CreateCaseMessageModal-secondary" onClick={onClose}>Create Another Case</button>}
                <button type="button" className="CreateCaseMessageModal-primary" onClick={onOverview} autoFocus>Return to Overview</button>
            </div>
        </dialog>,
        document.body
    );
}
