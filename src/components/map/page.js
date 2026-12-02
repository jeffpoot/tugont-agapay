"use client";

import {
    useEffect,
    useRef,
    useState
} from "react";

import { createPortal } from "react-dom";

import "@/app/style/resident.css";

import MapPickerWrapper from "@/components/map/MapPickerWrapper";
import useScrollLock from "@/hooks/useScrollLock";

/* =========================================================
   COORDINATE VALIDATION
   ========================================================= */

function validCoordinates(location) {
    if (
        location?.latitude == null ||
        location?.longitude == null ||
        String(location.latitude).trim() === "" ||
        String(location.longitude).trim() === ""
    ) {
        return false;
    }

    const latitude = Number(location.latitude);
    const longitude = Number(location.longitude);

    return (
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        Math.abs(latitude) <= 90 &&
        Math.abs(longitude) <= 180
    );
}

function normalizeCoordinates(latitude, longitude) {
    const location = {
        latitude,
        longitude
    };

    return validCoordinates(location)
        ? {
            latitude: Number(latitude),
            longitude: Number(longitude)
        }
        : {
            latitude: null,
            longitude: null
        };
}

/* =========================================================
   UNIVERSAL MAP MODAL
   ========================================================= */

export default function MapModal({
    isOpen,
    onClose,
    latitude,
    longitude,
    onSave,
    readOnly = false
}) {
    const modalRef = useRef(null);
    const saveLock = useRef(false);

    const mountedRef = useRef(false);

    const [selectedLocation, setSelectedLocation] =
        useState(() =>
            normalizeCoordinates(latitude, longitude)
        );

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useScrollLock(isOpen);

    const hasCoordinates =
        validCoordinates(selectedLocation);

    /* =====================================================
       COMPONENT LIFECYCLE
       ===================================================== */

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;
        };
    }, []);

    /* =====================================================
       RESET LOCATION WHEN OPENING
       ===================================================== */

    useEffect(() => {
        if (!isOpen) return;

        setSelectedLocation(
            normalizeCoordinates(latitude, longitude)
        );

        setError("");

    }, [isOpen, latitude, longitude]);

    /* =====================================================
       FOCUS MANAGEMENT
       ===================================================== */

    useEffect(() => {
        if (!isOpen) return;

        const previousFocus =
            document.activeElement;

        modalRef.current?.focus();

        return () => {
            if (
                previousFocus instanceof HTMLElement &&
                previousFocus.isConnected
            ) {
                previousFocus.focus();
            }
        };

    }, [isOpen]);

    /* =====================================================
       CLOSE MODAL
       ===================================================== */

    function handleClose() {
        if (saveLock.current) return;

        setError("");

        onClose?.();
    }

    /* =====================================================
       SELECT LOCATION
       ===================================================== */

    function handleLocationSelect(location) {
        if (
            readOnly ||
            saveLock.current ||
            !validCoordinates(location)
        ) {
            return;
        }

        setSelectedLocation(
            normalizeCoordinates(
                location.latitude,
                location.longitude
            )
        );

        setError("");
    }

    /* =====================================================
       SAVE LOCATION
       ===================================================== */

    async function handleSave() {
        if (
            readOnly ||
            saveLock.current ||
            !hasCoordinates ||
            typeof onSave !== "function"
        ) {
            return;
        }

        saveLock.current = true;

        setSaving(true);
        setError("");

        try {
            await onSave({
                ...selectedLocation,
                location: ""
            });

            if (mountedRef.current) {
                onClose?.();
            }

        } catch {
            if (mountedRef.current) {
                setError(
                    "Unable to save the selected location. Please try again."
                );
            }

        } finally {
            saveLock.current = false;

            if (mountedRef.current) {
                setSaving(false);
            }
        }
    }

    /* =====================================================
       KEYBOARD NAVIGATION
       ===================================================== */

    function handleKeyDown(event) {
        if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();

            handleClose();

            return;
        }

        if (event.key !== "Tab") return;

        const focusable = Array.from(
            modalRef.current?.querySelectorAll(
                [
                    "button:not([disabled])",
                    "a[href]",
                    '[tabindex="0"]',
                    "input:not([disabled])",
                    "select:not([disabled])"
                ].join(", ")
            ) || []
        ).filter(element =>
            element.getClientRects().length > 0
        );

        if (!focusable.length) {
            event.preventDefault();
            modalRef.current?.focus();
            return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        const current = document.activeElement;

        if (
            event.shiftKey &&
            (
                current === first ||
                !focusable.includes(current)
            )
        ) {
            event.preventDefault();
            last.focus();

        } else if (
            !event.shiftKey &&
            (
                current === last ||
                !focusable.includes(current)
            )
        ) {
            event.preventDefault();
            first.focus();
        }
    }

    if (
        !isOpen ||
        typeof document === "undefined"
    ) {
        return null;
    }

    /* =====================================================
       MODAL INTERFACE
       ===================================================== */

    return createPortal(
        <div
            className="MapModal-overlay"
            onClick={event => {
                event.stopPropagation();

                if (
                    event.target === event.currentTarget
                ) {
                    handleClose();
                }
            }}
        >
            <div
                ref={modalRef}
                className="MapModal-container"
                role="dialog"
                aria-modal="true"
                aria-labelledby="map-modal-title"
                aria-busy={saving}
                tabIndex={-1}
                onKeyDown={handleKeyDown}
            >

                {/* Header */}

                <div className="MapModal-header">

                    <div>

                        <h2 id="map-modal-title">
                            {readOnly
                                ? "Report Location"
                                : "Select Incident Location"}
                        </h2>

                        <p>
                            {readOnly
                                ? "Viewing the recorded location of this report."
                                : "Click on the map to place your incident pin."}
                        </p>

                    </div>

                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={saving}
                        aria-label="Close map"
                    >
                        &times;
                    </button>

                </div>

                {/* Map */}

                <div className="MapModal-map">

                    <MapPickerWrapper
                        latitude={selectedLocation.latitude}
                        longitude={selectedLocation.longitude}
                        readOnly={readOnly || saving}
                        onLocationSelect={
                            readOnly
                                ? undefined
                                : handleLocationSelect
                        }
                    />

                </div>

                {/* Coordinates */}

                <div
                    className="MapModal-coordinates"
                    aria-live="polite"
                >

                    <p>
                        Latitude:{" "}
                        {hasCoordinates
                            ? selectedLocation.latitude.toFixed(6)
                            : "Not selected"}
                    </p>

                    <p>
                        Longitude:{" "}
                        {hasCoordinates
                            ? selectedLocation.longitude.toFixed(6)
                            : "Not selected"}
                    </p>

                </div>

                {/* Error Feedback */}

                {error && (
                    <p role="alert">
                        {error}
                    </p>
                )}

                {/* Footer Actions */}

                <div className="MapModal-actions">

                    {readOnly ? (

                        <button
                            type="button"
                            onClick={handleClose}
                        >
                            Close
                        </button>

                    ) : (

                        <>
                            <button
                                type="button"
                                onClick={handleClose}
                                disabled={saving}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={
                                    !hasCoordinates ||
                                    saving ||
                                    typeof onSave !== "function"
                                }
                            >
                                {saving
                                    ? "Saving..."
                                    : "Save Location"}
                            </button>
                        </>

                    )}

                </div>

            </div>
        </div>,

        document.body
    );
}