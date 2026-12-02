"use client";

import dynamic from "next/dynamic";

const MapPreview = dynamic(
    () => import("./MapPreview"),
    {
        ssr: false,
        loading: () => <p>Loading map preview...</p>
    }
);

export default function MapPreviewWrapper(props) {
    return <MapPreview {...props} />;
}