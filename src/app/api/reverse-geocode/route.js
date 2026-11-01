
import { NextResponse } from "next/server";

export async function GET(request) {
    const { searchParams } = new URL(request.url);

    const latitude = searchParams.get("lat");
    const longitude = searchParams.get("lon");

    if (!latitude || !longitude) {
        return NextResponse.json(
            { error: "Missing coordinates." },
            { status: 400 }
        );
    }

    // Validate coordinates
    const lat = Number(latitude);
    const lon = Number(longitude);

    if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lon) ||
        lat < -90 ||
        lat > 90 ||
        lon < -180 ||
        lon > 180
    ) {
        return NextResponse.json(
            { error: "Invalid coordinates." },
            { status: 400 }
        );
    }

    try {
        // Request detailed location information from OpenStreetMap
        const url = new URL(
            "https://nominatim.openstreetmap.org/reverse"
        );

        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("lat", String(lat));
        url.searchParams.set("lon", String(lon));
        url.searchParams.set("zoom", "18");
        url.searchParams.set("addressdetails", "1");

        const response = await fetch(url, {
            headers: {
                "User-Agent": "TungotAgapay/1.0"
            },
            next: {
                revalidate: 86400
            }
        });

        if (!response.ok) {
            throw new Error("Location lookup failed.");
        }

        const data = await response.json();
        const address = data.address || {};

        // Collect available address details
        const locationParts = [
            address.house_number,
            address.road,

            // Smaller location details
            address.city_block,
            address.residential,
            address.neighbourhood,
            address.quarter,
            address.allotments,
            address.subdivision,

            // Local administrative areas
            address.suburb,
            address.village,
            address.hamlet,
            address.city_district,
            address.district,

            // Larger administrative areas
            address.municipality,
            address.town,
            address.city,
            address.county,
            address.state
        ];

        // Remove missing and duplicate values
        const locationName = locationParts
            .filter(Boolean)
            .filter((value, index, array) =>
                array.indexOf(value) === index
            )
            .join(", ");

        return NextResponse.json({
            location: locationName || data.display_name || "Unknown location"
        });

    } catch (error) {
        console.error("Reverse geocoding error:", error);

        return NextResponse.json(
            { error: "Unable to identify this location." },
            { status: 500 }
        );
    }
}
