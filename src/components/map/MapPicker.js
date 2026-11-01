
"use client";
import { useEffect } from "react";
import {
    MapContainer,
    TileLayer,
    Marker,
    useMapEvents,
    useMap,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

const markerIcon = new L.Icon({
    iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
    iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
    shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
});

function MapClickHandler({ onLocationSelect }) {
    useMapEvents({
        click(event) {
            onLocationSelect({
                latitude: event.latlng.lat,
                longitude: event.latlng.lng,
            });
        },
    });

    return null;
}
function MapUpdater({ latitude, longitude }) {
    const map = useMap();

    useEffect(() => {
        if (latitude == null || longitude == null) return;

        map.flyTo(
            [Number(latitude), Number(longitude)],
            18,
            { animate: true, duration: 1.5 }
        );
    }, [latitude, longitude, map]);

    return null;
}

export default function MapPicker({
    latitude,
    longitude,
    onLocationSelect,
}) {
    const defaultPosition = [14.22995, 120.97434];

    const position =
        latitude != null && longitude != null
            ? [Number(latitude), Number(longitude)]
            : defaultPosition;

    return (
        <MapContainer
            center={position}
            zoom={15}
            maxZoom={20}
            scrollWheelZoom={true}
            style={{ height: "350px", width: "100%" }}
        >
            <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                maxNativeZoom={19}
            />

            <MapClickHandler onLocationSelect={onLocationSelect} />

            {latitude != null && longitude != null && (
                <Marker
                    position={[Number(latitude), Number(longitude)]}
                    icon={markerIcon}
                />
            )}
        </MapContainer>
    );
}
