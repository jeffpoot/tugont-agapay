"use client";

import dynamic from "next/dynamic";

const MapPicker = dynamic(
    () => import("./MapPicker"),
    {
        ssr: false,
        loading: () => <p>Loading map...</p>
    }
);

export default function MapPickerWrapper(props) {
    return <MapPicker {...props} />;
}