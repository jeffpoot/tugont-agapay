"use client";

import { useEffect, useRef } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faRightFromBracket
} from "@fortawesome/free-solid-svg-icons";

import "./LogoutConfirmation.css";

export default function LogoutConfirmation({
    isOpen = false,
    onClose,
    onConfirm,
    loading = false,
    error = "",
    role = "resident"
}) {
    const dialogRef = useRef(null);
    const cancelRef = useRef(null);

    const theme = [
        "resident",
        "admin",
        "superadmin"
    ].includes(role) ? role : "resident";

    useEffect(() => {
        const dialog = dialogRef.current;

        if (!dialog) return;

        if (isOpen && !dialog.open) {
            dialog.showModal();
            cancelRef.current?.focus();
        } else if (!isOpen && dialog.open) {
            dialog.close();
        }
    }, [isOpen]);

    function handleClose() {
        if (!loading) {
            onClose?.();
        }
    }

    function handleCancel(event) {
        event.preventDefault();
        handleClose();
    }

    function handleBackdropClick(event) {
        if (event.target === dialogRef.current) {
            handleClose();
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className={`logout-confirmation logout-confirmation--${theme}`}
            aria-labelledby="logout-confirmation-title"
            aria-describedby="logout-confirmation-description"
            aria-busy={loading}
            onCancel={handleCancel}
            onClick={handleBackdropClick}
        >
            <div className="logout-confirmation-content">

                <div className="logout-confirmation-icon">
                    <FontAwesomeIcon
                        icon={faRightFromBracket}
                        aria-hidden="true"
                    />
                </div>

                <h2 id="logout-confirmation-title">
                    Confirm Logout
                </h2>

                <p id="logout-confirmation-description">
                    Are you sure you want to log out
                    of your account?
                </p>

                {error && (
                    <p
                        className="logout-confirmation-error"
                        role="alert"
                    >
                        {error}
                    </p>
                )}

                <div className="logout-confirmation-actions">

                    <button
                        ref={cancelRef}
                        type="button"
                        className="logout-confirmation-cancel"
                        onClick={handleClose}
                        disabled={loading}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="logout-confirmation-submit"
                        onClick={onConfirm}
                        disabled={loading}
                    >
                        {loading
                            ? "Logging out..."
                            : "Log Out"}
                    </button>

                </div>

            </div>
        </dialog>
    );
}
