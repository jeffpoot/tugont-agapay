"use client";
import "@/app/style/resident.css";
import { useEffect, useState } from "react";
import MapPickerWrapper from "@/components/map/MapPickerWrapper";

export default function MapModal({
    isOpen,
    onClose,
    latitude,
    longitude,
    onSave,
    readOnly = false
}) {
    const [selectedLocation, setSelectedLocation] = useState({
        latitude: latitude ?? null,
        longitude: longitude ?? null
    });

    useEffect(() => {
        if (isOpen) {
            setSelectedLocation({
                latitude: latitude ?? null,
                longitude: longitude ?? null
            });
        }
    }, [isOpen, latitude, longitude]);

    if (!isOpen) return null;

    async function handleSave() {
        if (readOnly) return;

        if (
            selectedLocation.latitude === null ||
            selectedLocation.longitude === null
        ) {
            return;
        }

        onSave?.({
            ...selectedLocation,
            location: ""
        });

        onClose();
    }

    return (
        <div
            className="MapModal-overlay"
            onClick={onClose}
        >
            <div
                className="MapModal-container"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="MapModal-header">
                    <div>
                        <h2>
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
                        onClick={onClose}
                        aria-label="Close map"
                    >
                        &times;
                    </button>
                </div>

                <div className="MapModal-map">
                    <MapPickerWrapper
                        latitude={selectedLocation.latitude}
                        longitude={selectedLocation.longitude}
                        onLocationSelect={
                            readOnly ? undefined : setSelectedLocation
                        }
                    />
                </div>

                <div className="MapModal-coordinates">
                    <p>
                        Latitude: {selectedLocation.latitude ?? "Not selected"}
                    </p>
                    <p>
                        Longitude: {selectedLocation.longitude ?? "Not selected"}
                    </p>
                </div>

                <div className="MapModal-actions">
                    {readOnly ? (
                        <button
                            type="button"
                            onClick={onClose}
                        >
                            Close
                        </button>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={onClose}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={
                                    selectedLocation.latitude === null ||
                                    selectedLocation.longitude === null
                                }
                            >
                                Save Location
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}