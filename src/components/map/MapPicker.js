"use client";

import { useEffect } from "react";

import {
    MapContainer,
    TileLayer,
    Marker,
    useMapEvents,
    useMap
} from "react-leaflet";

import L from "leaflet";

import "leaflet/dist/leaflet.css";

/* =========================================================
   MAP CONFIGURATION
   ========================================================= */

const DEFAULT_POSITION = [
    14.22995,
    120.97434
];

const markerIcon = new L.Icon({
    iconUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",

    iconRetinaUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",

    shadowUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",

    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

/* =========================================================
   COORDINATE VALIDATION
   ========================================================= */

function validCoordinates(latitude, longitude) {
    if (
        latitude == null ||
        longitude == null ||
        String(latitude).trim() === "" ||
        String(longitude).trim() === ""
    ) {
        return false;
    }

    const lat = Number(latitude);
    const lon = Number(longitude);

    return (
        Number.isFinite(lat) &&
        Number.isFinite(lon) &&
        Math.abs(lat) <= 90 &&
        Math.abs(lon) <= 180
    );
}

/* =========================================================
   MAP CLICK HANDLER
   ========================================================= */

function MapClickHandler({
    onLocationSelect,
    readOnly
}) {
    useMapEvents({
        click(event) {
            if (
                readOnly ||
                typeof onLocationSelect !== "function"
            ) {
                return;
            }

            const {
                lat,
                lng
            } = event.latlng.wrap();

            if (!validCoordinates(lat, lng)) {
                return;
            }

            onLocationSelect({
                latitude: lat,
                longitude: lng
            });
        }
    });

    return null;
}

/* =========================================================
   MAP POSITION UPDATER
   ========================================================= */

function MapUpdater({
    latitude,
    longitude
}) {
    const map = useMap();

    useEffect(() => {
        if (
            !validCoordinates(
                latitude,
                longitude
            )
        ) {
            return;
        }

        const position = L.latLng(
            Number(latitude),
            Number(longitude)
        );

        // Avoid recentering when the pin is already visible.
        if (map.getBounds().contains(position)) {
            return;
        }

        const reducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        map.panTo(position, {
            animate: !reducedMotion,
            duration: 0.5
        });

    }, [latitude, longitude, map]);

    return null;
}

/* =========================================================
   RESPONSIVE MAP SIZE
   ========================================================= */

function MapResizeHandler() {
    const map = useMap();

    useEffect(() => {
        const container = map.getContainer();

        const frame = requestAnimationFrame(() => {
            map.invalidateSize({
                pan: false
            });
        });

        if (
            typeof ResizeObserver === "undefined"
        ) {
            return () => {
                cancelAnimationFrame(frame);
            };
        }

        const observer = new ResizeObserver(() => {
            map.invalidateSize({
                pan: false,
                debounceMoveend: true
            });
        });

        observer.observe(container);

        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
        };

    }, [map]);

    return null;
}

/* =========================================================
   UNIVERSAL MAP PICKER
   ========================================================= */

export default function MapPicker({
    latitude,
    longitude,
    onLocationSelect,
    readOnly = false
}) {
    const hasCoordinates =
        validCoordinates(latitude, longitude);

    const position = hasCoordinates
        ? [
            Number(latitude),
            Number(longitude)
        ]
        : DEFAULT_POSITION;

    return (
        <MapContainer
            center={position}
            zoom={hasCoordinates ? 18 : 15}
            maxZoom={20}
            scrollWheelZoom={true}
            style={{
                height: "350px",
                width: "100%"
            }}
        >

            {/* OpenStreetMap Tiles */}

            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                maxNativeZoom={19}
            />

            {/* Location Selection */}

            <MapClickHandler
                onLocationSelect={onLocationSelect}
                readOnly={readOnly}
            />

            {/* Position Updates */}

            <MapUpdater
                latitude={latitude}
                longitude={longitude}
            />

            {/* Responsive Size Updates */}

            <MapResizeHandler />

            {/* Incident Marker */}

            {hasCoordinates && (
                <Marker
                    position={position}
                    icon={markerIcon}
                    draggable={false}
                />
            )}

        </MapContainer>
    );
}