import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/* =========================================================
   GEOCODING CONFIGURATION
   ========================================================= */

const GEOCODING_URL =
    "https://api.geoapify.com/v1/geocode/autocomplete";

const SABUTAN = {
    latitude: 14.22995,
    longitude: 120.97434
};

const MIN_QUERY_LENGTH = 4;
const MAX_QUERY_LENGTH = 250;
const MAX_RESULTS = 5;

const REQUEST_TIMEOUT = 10000;

const RATE_LIMIT = 60;
const RATE_WINDOW = 60000;

const requestHistory = new Map();

/* =========================================================
   RESPONSE HELPER
   ========================================================= */

function respond(data, status = 200, headers = {}) {
    return NextResponse.json(data, {
        status,
        headers: {
            "Cache-Control": "private, no-store",
            ...headers
        }
    });
}

/* =========================================================
   BASIC PER-USER RATE LIMIT
   ========================================================= */

function allowRequest(userId) {
    const now = Date.now();

    // Remove expired entries.
    for (const [id, entry] of requestHistory) {
        if (now >= entry.expiresAt) {
            requestHistory.delete(id);
        }
    }

    const entry = requestHistory.get(userId);

    if (!entry) {
        requestHistory.set(userId, {
            count: 1,
            expiresAt: now + RATE_WINDOW
        });

        return true;
    }

    if (entry.count >= RATE_LIMIT) {
        return false;
    }

    entry.count += 1;

    return true;
}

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
   ADDRESS AUTOCOMPLETE ENDPOINT
   ========================================================= */

export async function GET(request) {
    try {

        /* =============================================
           STEP 1 — VALIDATE REQUEST
           ============================================= */

        const { searchParams } = new URL(request.url);

        const query = (
            searchParams.get("q") || ""
        )
            .trim()
            .replace(/\s+/g, " ");

        if (query.length < MIN_QUERY_LENGTH) {
            return respond({
                results: []
            });
        }

        if (query.length > MAX_QUERY_LENGTH) {
            return respond(
                {
                    error: "The location search is too long."
                },
                400
            );
        }

        /* =============================================
           STEP 2 — VERIFY AUTHENTICATED USER
           ============================================= */

        const supabase = await createClient();

        const {
            data: { user },
            error: authError
        } = await supabase.auth.getUser();

        if (authError || !user) {
            return respond(
                {
                    error: "Authentication is required."
                },
                401
            );
        }

        /* =============================================
           STEP 3 — LIMIT REQUEST FREQUENCY
           ============================================= */

        if (!allowRequest(user.id)) {
            return respond(
                {
                    error: "Too many location searches. Please try again shortly."
                },
                429,
                {
                    "Retry-After": "60"
                }
            );
        }

        /* =============================================
           STEP 4 — CHECK SERVER API KEY
           ============================================= */

        const apiKey = process.env.GEOAPIFY_API_KEY;

        if (!apiKey?.trim()) {
            return respond(
                {
                    error: "Location search is currently unavailable."
                },
                503
            );
        }

        /* =============================================
           STEP 5 — PREPARE GEOAPIFY REQUEST
           ============================================= */

        const params = new URLSearchParams({
            text: query,

            // Restrict suggestions to the Philippines.
            filter: "countrycode:ph",

            // Prioritize Barangay Sabutan.
            bias: `proximity:${SABUTAN.longitude},${SABUTAN.latitude}`,

            limit: String(MAX_RESULTS),

            format: "json",
            lang: "en",
            apiKey
        });

        /* =============================================
           STEP 6 — REQUEST LOCATION SUGGESTIONS
           ============================================= */

        const response = await fetch(
            `${GEOCODING_URL}?${params.toString()}`,
            {
                cache: "no-store",

                signal: AbortSignal.timeout(
                    REQUEST_TIMEOUT
                ),

                headers: {
                    Accept: "application/json"
                }
            }
        );

        if (response.status === 429) {
            return respond(
                {
                    error: "The location service is temporarily busy."
                },
                429,
                {
                    "Retry-After": "60"
                }
            );
        }

        if (!response.ok) {
            return respond(
                {
                    error: "Unable to search for locations."
                },
                502
            );
        }

        /* =============================================
           STEP 7 — VALIDATE RESPONSE
           ============================================= */

        const data = await response.json();

        if (!Array.isArray(data?.results)) {
            return respond(
                {
                    error: "The location service returned an invalid response."
                },
                502
            );
        }

        /* =============================================
           STEP 8 — NORMALIZE LOCATION RESULTS
           ============================================= */

        const results = [];
        const seen = new Set();

        for (const item of data.results) {
            if (
                !validCoordinates(item?.lat, item?.lon) ||
                typeof item.formatted !== "string" ||
                !item.formatted.trim()
            ) {
                continue;
            }

            const latitude = Number(item.lat);
            const longitude = Number(item.lon);
            const location = item.formatted.trim();

            const uniqueKey = [
                location.toLowerCase(),
                latitude.toFixed(6),
                longitude.toFixed(6)
            ].join("|");

            if (seen.has(uniqueKey)) {
                continue;
            }

            seen.add(uniqueKey);

            results.push({
                id:
                    item.place_id ||
                    `${latitude},${longitude}`,

                location,
                latitude,
                longitude
            });

            if (results.length >= MAX_RESULTS) {
                break;
            }
        }

        /* =============================================
           STEP 9 — RETURN NORMALIZED RESULTS
           ============================================= */

        return respond({
            results
        });

    } catch (error) {

        if (
            error?.name === "TimeoutError" ||
            error?.name === "AbortError"
        ) {
            return respond(
                {
                    error: "Location search timed out. Please try again."
                },
                504
            );
        }

        return respond(
            {
                error: "Location search is currently unavailable."
            },
            500
        );
    }
}