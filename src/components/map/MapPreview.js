"use client";

/* =========================================================
   MAP CONFIGURATION
   ========================================================= */

const DEFAULT_POSITION = [
    14.22995,
    120.97434
];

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
   MAP PREVIEW COMPONENT
   ========================================================= */

export default function MapPreview({
    latitude,
    longitude
}) {
    const hasCoordinates =
        validCoordinates(latitude, longitude);

    const position = hasCoordinates
        ? [
            Number(latitude),
            Number(longitude)
        ]
        : DEFAULT_POSITION;

    const [lat, lon] = position;

    const bbox = [
        Math.max(-180, lon - 0.005),
        Math.max(-90, lat - 0.003),
        Math.min(180, lon + 0.005),
        Math.min(90, lat + 0.003)
    ].join(",");

    const params = new URLSearchParams({
        bbox,
        layer: "mapnik"
    });

    /*
     * Only display a marker when actual incident
     * coordinates are available.
     */

    if (hasCoordinates) {
        params.set(
            "marker",
            `${lat},${lon}`
        );
    }

    const mapUrl =
        `https://www.openstreetmap.org/export/embed.html?${params.toString()}`;

    return (
        <iframe
            title={
                hasCoordinates
                    ? "Selected incident location preview"
                    : "Map preview without a selected incident location"
            }
            src={mapUrl}
            width="100%"
            height="150"
            style={{
                border: 0,
                pointerEvents: "none"
            }}
            tabIndex={-1}
            loading="lazy"
        />
    );
}