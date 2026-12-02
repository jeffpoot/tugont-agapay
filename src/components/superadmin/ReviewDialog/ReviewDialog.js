"use client";

import {
    useEffect,
    useId,
    useRef
} from "react";

import useScrollLock from "@/hooks/useScrollLock";

/* =========================================================
   SHARED SUPER ADMIN REVIEW DIALOG
   ========================================================= */

export default function ReviewDialog({
    variant = "report-resolved",
    title,
    loading = false,
    onClose,
    children
}) {
    const dialogRef = useRef(null);
    const titleId = useId();

    useScrollLock(true);

    /* =====================================================
       NATIVE DIALOG LIFECYCLE
       ===================================================== */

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
                previousFocus.focus({
                    preventScroll: true
                });
            }
        };
    }, []);

    /* =====================================================
       CLOSE PROTECTION
       ===================================================== */

    function requestClose() {
        if (loading) return;

        onClose?.();
    }

    function handleCancel(event) {
        event.preventDefault();
        event.stopPropagation();

        requestClose();
    }

    /* =====================================================
       DIALOG INTERFACE
       ===================================================== */

    return (
        <dialog
            ref={dialogRef}
            className="superadmin-native-review-dialog"
            aria-labelledby={titleId}
            aria-busy={loading}
            onCancel={handleCancel}
            style={{
                position: "fixed",
                inset: 0,
                width: "100%",
                height: "100%",
                maxWidth: "none",
                maxHeight: "none",
                margin: 0,
                padding: 0,
                border: 0,
                background: "transparent",
                overflow: "hidden"
            }}
        >

            <div
                className={`${variant}-overlay`}
                onClick={event => {
                    if (
                        event.target === event.currentTarget
                    ) {
                        requestClose();
                    }
                }}
            >

                <div
                    className={`${variant}-modal`}
                    onClick={event =>
                        event.stopPropagation()
                    }
                >

                    {typeof children === "function"
                        ? children({
                            titleId,
                            title,
                            requestClose
                        })
                        : children}

                </div>

            </div>

        </dialog>
    );
}