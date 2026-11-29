import { NextResponse } from "next/server";

export async function GET(request) {
    try {
        const { searchParams } = new URL(request.url);

        const query = searchParams.get("q")?.trim();

        if (!query || query.length < 4 || query.length > 250) {
            return NextResponse.json(
                { results: [] }
            );
        }

        const apiKey = process.env.GEOAPIFY_API_KEY;

        if (!apiKey) {
            return NextResponse.json(
                { error: "Geocoding API key is not configured." },
                { status: 500 }
            );
        }

        const params = new URLSearchParams({
            text: query,
            filter: "countrycode:ph",
            bias: "proximity:120.97434,14.22995",
            limit: "5",
            format: "json",
            lang: "en",
            apiKey
        });

        const response = await fetch(
            `https://api.geoapify.com/v1/geocode/autocomplete?${params}`,
            {
                cache: "no-store",
                signal: AbortSignal.timeout(10000)
            }
        );

        if (!response.ok) {
            return NextResponse.json(
                { error: "Unable to search for locations." },
                { status: 502 }
            );
        }

        const data = await response.json();

        const results = (data.results || [])
            .filter(item =>
                item.lat != null &&
                item.lon != null &&
                Number.isFinite(Number(item.lat)) &&
                Number.isFinite(Number(item.lon))
            )
            .map(item => ({
                id: item.place_id,
                location: item.formatted,
                latitude: Number(item.lat),
                longitude: Number(item.lon)
            }));

        return NextResponse.json({ results });

    } catch (error) {
        console.error("Geocoding request failed:", error.name);

        return NextResponse.json(
            { error: "Location search is currently unavailable." },
            { status: 500 }
        );
    }
}