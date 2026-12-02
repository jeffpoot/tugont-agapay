"use client";

import {
    useEffect,
    useId,
    useRef,
    useState
} from "react";

import useScrollLock from "@/hooks/useScrollLock";

/* =========================================================
   SHARED RESIDENT CONFIRMATION DIALOG
   ========================================================= */

export default function ResidentConfirmDialog({
    variant,
    loading = false,
    onDismiss,
    children
}) {
    const dialogRef = useRef(null);
    const actionLock = useRef(false);
    const mountedRef = useRef(false);

    const titleId = useId();
    const descriptionId = useId();

    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState("");

    const busy = loading || processing;

    useScrollLock(true);

    /* =====================================================
       NATIVE DIALOG LIFECYCLE
       ===================================================== */

    useEffect(() => {
        mountedRef.current = true;

        const dialog = dialogRef.current;
        const previousFocus = document.activeElement;

        if (dialog && !dialog.open) {
            dialog.showModal();
        }

        return () => {
            mountedRef.current = false;

            if (dialog?.open) {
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
       PROTECTED ACTION EXECUTION
       ===================================================== */

    async function runAction(action) {
        if (
            loading ||
            actionLock.current ||
            typeof action !== "function"
        ) {
            return;
        }

        actionLock.current = true;

        setProcessing(true);
        setError("");

        try {
            await action();

        } catch (err) {
            if (mountedRef.current) {
                setError(
                    err?.message ||
                    "Unable to complete the action. Please try again."
                );
            }

        } finally {
            actionLock.current = false;

            if (mountedRef.current) {
                setProcessing(false);
            }
        }
    }

    /* =====================================================
       ESCAPE KEY DISMISSAL
       ===================================================== */

    function handleCancel(event) {
        event.preventDefault();
        event.stopPropagation();

        if (
            busy ||
            actionLock.current
        ) {
            return;
        }

        runAction(onDismiss);
    }

    /* =====================================================
       DIALOG INTERFACE
       ===================================================== */

    return (
        <dialog
            ref={dialogRef}
            className="report-confirm-overlay resident-native-confirm"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            aria-busy={busy}
            onCancel={handleCancel}
            onClick={event =>
                event.stopPropagation()
            }
        >

            <div
                className={`report-confirm-modal ${variant}`}
            >

                {children({
                    titleId,
                    descriptionId,
                    busy,
                    error,
                    runAction
                })}

            </div>

        </dialog>
    );
}