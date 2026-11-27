"use client";

import { useEffect } from "react";
import StatisticsMapWrapper from "./StatisticsMapWrapper";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";

export default function StatisticsMapModal({
    isOpen,
    onClose,
    reports = []
}) {

    useEffect(() => {
        if (!isOpen) return;

        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        function handleKeyDown(event) {
            if (event.key === "Escape") {
                onClose();
            }
        }

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;

            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };

    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className="statistics-map-modal-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Complaint and report locations"
        >

            <div className="statistics-map-modal-container">

                {/* Header */}
                <div className="statistics-map-modal-header">

                    <div>
                        <h2>Complaint / Report Locations</h2>

                        <p>
                            View reported incidents and affected areas.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="statistics-map-modal-close"
                        onClick={onClose}
                        aria-label="Close map"
                    >
                        <FontAwesomeIcon icon={faXmark} />
                    </button>

                </div>

                {/* Priority Legend */}
                <div className="statistics-map-modal-legend">

                    <div className="location-legend-item non-urgent">
                        <span></span>
                        <p>Non-Urgent</p>
                    </div>

                    <div className="location-legend-item attention-needed">
                        <span></span>
                        <p>Attention Needed</p>
                    </div>

                    <div className="location-legend-item urgent">
                        <span></span>
                        <p>Urgent</p>
                    </div>

                </div>

                {/* Full Screen Map */}
                <div className="statistics-map-modal-content">

                    <StatisticsMapWrapper
                        reports={reports}
                        expanded={true}
                    />

                </div>

            </div>

        </div>
    );
}