"use client";

import { useEffect, useState, useRef } from "react";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faWifi,
    faRotateRight,
    faCircleNotch
} from "@fortawesome/free-solid-svg-icons";

import "./ConnectionLost.css";

export default function ConnectionLost() {

    const [isOffline, setIsOffline] = useState(false);
    const [isChecking, setIsChecking] = useState(false);

    const dialogRef = useRef(null);
    const timerRef = useRef(null);

    /* =====================================================
       CONNECTION DETECTION
       ===================================================== */

    useEffect(() => {

        function handleOffline() {
            setIsOffline(true);
        }

        function handleOnline() {
            setIsOffline(false);
            setIsChecking(false);
        }

        setIsOffline(!navigator.onLine);

        window.addEventListener("offline", handleOffline);
        window.addEventListener("online", handleOnline);

        return () => {
            window.removeEventListener("offline", handleOffline);
            window.removeEventListener("online", handleOnline);

            clearTimeout(timerRef.current);
        };

    }, []);

    /* =====================================================
       MODAL VISIBILITY
       ===================================================== */

    useEffect(() => {

        const dialog = dialogRef.current;

        if (!dialog) return;

        if (isOffline && !dialog.open) {
            dialog.showModal();
        }

        if (!isOffline && dialog.open) {
            dialog.close();
        }

    }, [isOffline]);

    /* =====================================================
       MANUAL CONNECTION CHECK
       ===================================================== */

    function handleRetry() {

        if (isChecking) return;

        setIsChecking(true);

        timerRef.current = setTimeout(() => {

            setIsOffline(!navigator.onLine);
            setIsChecking(false);

        }, 800);

    }

    /* =====================================================
       CONNECTION LOST INTERFACE
       ===================================================== */

    return (
        <dialog
            ref={dialogRef}
            className="ConnectionLost-dialog"
            aria-labelledby="connection-lost-title"
            aria-describedby="connection-lost-description"
            onCancel={event => event.preventDefault()}
        >

            <div className="ConnectionLost-card">

                <div className="ConnectionLost-icon">
                    <FontAwesomeIcon icon={faWifi} />
                </div>

                <span className="ConnectionLost-error-code">
                    NETWORK ERROR
                </span>

                <h1 id="connection-lost-title">
                    Connection Lost
                </h1>

                <p
                    id="connection-lost-description"
                    className="ConnectionLost-description"
                >
                    Your internet connection has been interrupted.
                    Please reconnect to continue using the system.
                </p>

                <div
                    className="ConnectionLost-status"
                    role="status"
                >
                    <FontAwesomeIcon
                        icon={faCircleNotch}
                        spin
                    />

                    <span>
                        {isChecking
                            ? "Checking connection..."
                            : "Waiting for connection..."}
                    </span>
                </div>

                <button
                    type="button"
                    className="ConnectionLost-retry"
                    onClick={handleRetry}
                    disabled={isChecking}
                >
                    <FontAwesomeIcon
                        icon={isChecking
                            ? faCircleNotch
                            : faRotateRight}
                        spin={isChecking}
                    />

                    {isChecking
                        ? "Checking..."
                        : "Try Again"}
                </button>

                <div className="ConnectionLost-footer">

                    <h2>Tugon&apos;t Agapay</h2>

                    <p>
                        Community Complaint and Disaster
                        Report System
                    </p>

                </div>

            </div>

        </dialog>
    );
}