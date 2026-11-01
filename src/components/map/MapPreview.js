
"use client";

const DEFAULT_POSITION = [14.22995, 120.97434];

export default function MapPreview({ latitude, longitude }) {
    const hasCoordinates =
        latitude != null && longitude != null;

    const position = hasCoordinates
        ? [Number(latitude), Number(longitude)]
        : DEFAULT_POSITION;

    const [lat, lon] = position;

    const bbox = [
        lon - 0.005,
        lat - 0.003,
        lon + 0.005,
        lat + 0.003
    ].join(",");

    const mapUrl =
        `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${lat}%2C${lon}`;

    return (
        <iframe
            title="Selected incident location preview"
            src={mapUrl}
            width="100%"
            height="150"
            style={{
                border: 0,
                pointerEvents: "none"
            }}
            loading="lazy"
        />
    );
}
