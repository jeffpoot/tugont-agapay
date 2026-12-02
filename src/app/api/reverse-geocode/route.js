import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/* =========================================================
   REVERSE GEOCODING CONFIGURATION
   ========================================================= */

const REVERSE_GEOCODING_URL =
    process.env.NOMINATIM_REVERSE_URL ||
    "https://nominatim.openstreetmap.org/reverse";

const REQUEST_TIMEOUT = 8000;

// One outgoing request per second, per server process.
const MIN_REQUEST_INTERVAL = 1000;

// Cache successful lookups for 24 hours.
const CACHE_DURATION = 24 * 60 * 60 * 1000;

const MAX_CACHE_ENTRIES = 500;

let lastRequestAt = 0;
let requestInProgress = false;

const locationCache = new Map();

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
   TEMPORARY LOCATION CACHE
   ========================================================= */

function getCachedLocation(key) {
    const entry = locationCache.get(key);

    if (!entry) {
        return null;
    }

    if (Date.now() >= entry.expiresAt) {
        locationCache.delete(key);

        return null;
    }

    return entry.location;
}

function cacheLocation(key, location) {
    const now = Date.now();

    // Remove expired entries.
    for (const [cachedKey, entry] of locationCache) {
        if (now >= entry.expiresAt) {
            locationCache.delete(cachedKey);
        }
    }

    // Keep memory usage bounded.
    if (locationCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey =
            locationCache.keys().next().value;

        locationCache.delete(oldestKey);
    }

    locationCache.set(key, {
        location,
        expiresAt: now + CACHE_DURATION
    });
}

/* =========================================================
   FORMAT LOCATION ADDRESS
   ========================================================= */

function formatLocation(data) {
    const address = data?.address || {};

    const street = [
        address.house_number,
        address.road
    ]
        .filter(value =>
            typeof value === "string" &&
            value.trim()
        )
        .join(" ");

    const locationParts = [
        street,

        address.city_block,
        address.residential,
        address.neighbourhood,
        address.quarter,
        address.allotments,
        address.subdivision,

        address.suburb,
        address.village,
        address.hamlet,
        address.city_district,
        address.district,

        address.municipality,
        address.town,
        address.city,
        address.county,
        address.state
    ];

    const parts = [];
    const seen = new Set();

    for (const value of locationParts) {
        if (
            typeof value !== "string" ||
            !value.trim()
        ) {
            continue;
        }

        const normalized = value.trim();
        const key = normalized.toLowerCase();

        if (seen.has(key)) {
            continue;
        }

        seen.add(key);
        parts.push(normalized);
    }

    if (parts.length > 0) {
        return parts.join(", ");
    }

    if (
        typeof data?.display_name === "string" &&
        data.display_name.trim()
    ) {
        return data.display_name.trim();
    }

    return null;
}

/* =========================================================
   REVERSE GEOCODING ENDPOINT
   ========================================================= */

export async function GET(request) {
    let acquiredRequestLock = false;

    try {

        /* =============================================
           STEP 1 — VALIDATE COORDINATES
           ============================================= */

        const { searchParams } = new URL(request.url);

        const latitude = searchParams.get("lat");
        const longitude = searchParams.get("lon");

        if (
            !validCoordinates(
                latitude,
                longitude
            )
        ) {
            return respond(
                {
                    error: "Invalid or missing coordinates."
                },
                400
            );
        }

        const lat = Number(latitude);
        const lon = Number(longitude);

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
           STEP 3 — CHECK LOCATION CACHE
           ============================================= */

        const normalizedLatitude = lat.toFixed(6);
        const normalizedLongitude = lon.toFixed(6);

        const cacheKey =
            `${normalizedLatitude},${normalizedLongitude}`;

        const cachedLocation =
            getCachedLocation(cacheKey);

        if (cachedLocation) {
            return respond({
                location: cachedLocation
            });
        }

        /* =============================================
           STEP 4 — LIMIT OUTGOING REQUESTS
           ============================================= */

        const now = Date.now();

        if (
            requestInProgress ||
            now - lastRequestAt <
                MIN_REQUEST_INTERVAL
        ) {
            return respond(
                {
                    error: "The location service is busy. Please try again shortly."
                },
                429,
                {
                    "Retry-After": "1"
                }
            );
        }

        requestInProgress = true;
        acquiredRequestLock = true;

        lastRequestAt = now;

        /* =============================================
           STEP 5 — PREPARE NOMINATIM REQUEST
           ============================================= */

        const url = new URL(
            REVERSE_GEOCODING_URL
        );

        url.searchParams.set(
            "format",
            "jsonv2"
        );

        url.searchParams.set(
            "lat",
            normalizedLatitude
        );

        url.searchParams.set(
            "lon",
            normalizedLongitude
        );

        url.searchParams.set(
            "zoom",
            "18"
        );

        url.searchParams.set(
            "addressdetails",
            "1"
        );

        /* =============================================
           STEP 6 — REQUEST ACTUAL LOCATION
           ============================================= */

        const response = await fetch(url, {
            cache: "no-store",

            signal: AbortSignal.timeout(
                REQUEST_TIMEOUT
            ),

            headers: {
                Accept: "application/json",

                "Accept-Language": "en",

                "User-Agent":
                    process.env.NOMINATIM_USER_AGENT ||
                    "TugontAgapay/1.0"
            }
        });

        if (response.status === 429) {
            return respond(
                {
                    error: "The location service is temporarily busy."
                },
                429,
                {
                    "Retry-After":
                        response.headers.get("Retry-After") ||
                        "60"
                }
            );
        }

        if (response.status === 404) {
            return respond(
                {
                    error: "No address could be found for this location."
                },
                404
            );
        }

        if (!response.ok) {
            return respond(
                {
                    error: "Unable to identify this location."
                },
                502
            );
        }

        /* =============================================
           STEP 7 — VALIDATE AND FORMAT ADDRESS
           ============================================= */

        const data = await response.json();

        if (
            !data ||
            data.error
        ) {
            return respond(
                {
                    error: "No address could be found for this location."
                },
                404
            );
        }

        const location = formatLocation(data);

        if (!location) {
            return respond(
                {
                    error: "No address could be found for this location."
                },
                404
            );
        }

        /* =============================================
           STEP 8 — CACHE SUCCESSFUL RESULT
           ============================================= */

        cacheLocation(cacheKey, location);

        /* =============================================
           STEP 9 — RETURN LOCATION
           ============================================= */

        return respond({
            location
        });

    } catch (error) {

        if (
            error?.name === "TimeoutError" ||
            error?.name === "AbortError"
        ) {
            return respond(
                {
                    error: "Location lookup timed out. Please try again."
                },
                504
            );
        }

        return respond(
            {
                error: "Unable to identify this location."
            },
            500
        );

    } finally {

        if (acquiredRequestLock) {
            requestInProgress = false;
        }

    }
}