"use client";

import { useEffect, useMemo } from "react";

import {
    MapContainer,
    TileLayer,
    Circle,
    CircleMarker,
    Popup,
    useMap
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";


// Default map position
const DEFAULT_POSITION = [14.22995, 120.97434];


// Geographic area configuration (meters)
const GROUP_DISTANCE = 250;
const MIN_RADIUS = 60;
const RADIUS_GROWTH = 35;
const AREA_PADDING = 30;


// Priority colors
const PRIORITY_COLORS = {
    non_urgent: "#3D805D",
    attention_needed: "#FF9500",
    urgent: "#D43D3D",
    unknown: "#808080"
};


// Priority labels
const PRIORITY_LABELS = {
    non_urgent: "Non-Urgent",
    attention_needed: "Attention Needed",
    urgent: "Urgent",
    unknown: "Unspecified"
};


// Priority rendering order
const PRIORITY_LEVELS = {
    unknown: 0,
    non_urgent: 1,
    attention_needed: 2,
    urgent: 3
};


// Report status labels
const STATUS_LABELS = {
    pending: "Pending",
    in_progress: "In Progress",
    resolved: "Resolved",
    rejected: "Rejected"
};


// Report type labels
const REPORT_TYPE_LABELS = {
    community_complaint: "Community Complaint",
    disaster_report: "Disaster Report"
};


// Normalize priority values
function normalizePriority(value) {

    const priority = String(value ?? "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

    return Object.prototype.hasOwnProperty.call(
        PRIORITY_COLORS,
        priority
    )
        ? priority
        : "unknown";
}


// Normalize report status
function normalizeStatus(value) {

    return String(value ?? "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");
}


// Format report date
function formatDate(value) {

    if (!value) return "Not available";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleDateString("en-PH", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "Asia/Manila"
    });
}


// Calculate geographic distance in meters
function calculateDistance(lat1, lng1, lat2, lng2) {

    return L.latLng(lat1, lng1).distanceTo(
        L.latLng(lat2, lng2)
    );
}


// Calculate the geographic center of an area
function calculateAreaCenter(reports) {

    const latitude =
        reports.reduce(
            (total, report) => total + report.latitude,
            0
        ) / reports.length;

    const longitude =
        reports.reduce(
            (total, report) => total + report.longitude,
            0
        ) / reports.length;

    return {
        latitude,
        longitude
    };
}


// Calculate expanding area radius
function calculateAreaRadius(area) {

    // Increase radius according to report count
    const countRadius =
        MIN_RADIUS +
        Math.sqrt(area.reports.length - 1) *
        RADIUS_GROWTH;


    // Find the farthest report from the area center
    const farthestDistance = area.reports.reduce(
        (maximum, report) => {

            const distance = calculateDistance(
                area.latitude,
                area.longitude,
                report.latitude,
                report.longitude
            );

            return Math.max(maximum, distance);

        },
        0
    );


    // Ensure the circle covers all grouped reports
    const coverageRadius =
        farthestDistance + AREA_PADDING;


    return Math.max(
        MIN_RADIUS,
        countRadius,
        coverageRadius
    );
}


// Group reports by geographic distance AND priority
function groupReportsByArea(reports) {

    const areas = [];


    // Maintain consistent grouping between page loads
    const sortedReports = [...reports].sort((a, b) =>

        PRIORITY_LEVELS[a.priority] -
        PRIORITY_LEVELS[b.priority] ||

        a.latitude - b.latitude ||

        a.longitude - b.longitude ||

        String(a.id).localeCompare(String(b.id))

    );


    sortedReports.forEach(report => {

        let nearestArea = null;
        let nearestDistance = Infinity;


        // Find an existing area with the same priority
        areas.forEach(area => {

            // Different priorities cannot be grouped
            if (area.priority !== report.priority) {
                return;
            }


            const distance = calculateDistance(
                area.latitude,
                area.longitude,
                report.latitude,
                report.longitude
            );


            // Group only if geographically close
            if (
                distance <= GROUP_DISTANCE &&
                distance < nearestDistance
            ) {

                nearestArea = area;
                nearestDistance = distance;

            }

        });


        // Add report to an existing matching area
        if (nearestArea) {

            nearestArea.reports.push(report);


            // Recalculate the geographic center
            const center = calculateAreaCenter(
                nearestArea.reports
            );

            nearestArea.latitude = center.latitude;
            nearestArea.longitude = center.longitude;

        } else {

            // Create a separate area for this priority
            areas.push({

                id: `${report.priority}-${report.id}`,

                latitude: report.latitude,

                longitude: report.longitude,

                priority: report.priority,

                reports: [report]

            });

        }

    });


    // Prepare final geographic areas
    return areas.map(area => {

        return {

            ...area,

            count: area.reports.length,

            radius: calculateAreaRadius(area)

        };

    }).sort((a, b) =>

        // Render larger circles first
        b.radius - a.radius ||

        // For equally sized circles, render urgent last
        PRIORITY_LEVELS[a.priority] -
        PRIORITY_LEVELS[b.priority]

    );
}


// Automatically fit all geographic areas
function MapBoundsUpdater({ areas, expanded }) {

    const map = useMap();

    useEffect(() => {

        let animationFrame;


        function updateMapBounds() {

            animationFrame = requestAnimationFrame(() => {

                map.invalidateSize();


                // Default map position when no active reports exist
                if (areas.length === 0) {

                    map.setView(
                        DEFAULT_POSITION,
                        15,
                        {
                            animate: false
                        }
                    );

                    return;
                }


                const bounds = L.latLngBounds([]);


                // Calculate geographic area boundaries directly
                areas.forEach(area => {

                    const center = L.latLng(
                        area.latitude,
                        area.longitude
                    );


                    const areaBounds = center.toBounds(
                        area.radius * 2
                    );


                    bounds.extend(areaBounds);

                });


                // Adjust map to display all report areas
                if (bounds.isValid()) {

                    map.fitBounds(bounds, {

                        padding: expanded
                            ? [45, 45]
                            : [25, 25],

                        maxZoom: 17,

                        animate: false

                    });

                }

            });

        }


        map.whenReady(updateMapBounds);


        // Cleanup
        return () => {

            map.off("load", updateMapBounds);

            if (animationFrame != null) {

                cancelAnimationFrame(animationFrame);

            }

        };

    }, [areas, expanded, map]);


    return null;
}


// Main Statistics Map component
export default function StatisticsMap({

    reports = [],

    expanded = false

}) {


    // Filter active reports and validate coordinates
    const validReports = useMemo(() => {

        return reports

            // Only pending and in-progress reports
            .filter(report => {

                const status = normalizeStatus(
                    report.status
                );

                return (
                    status === "pending" ||
                    status === "in_progress"
                );

            })


            // Exclude missing coordinates
            .filter(report =>

                report.latitude != null &&

                report.longitude != null &&

                String(report.latitude).trim() !== "" &&

                String(report.longitude).trim() !== ""

            )


            // Normalize database values
            .map(report => ({

                ...report,

                latitude: Number(report.latitude),

                longitude: Number(report.longitude),

                priority: normalizePriority(
                    report.priority
                ),

                status: normalizeStatus(
                    report.status
                )

            }))


            // Validate coordinate ranges
            .filter(report =>

                Number.isFinite(report.latitude) &&

                Number.isFinite(report.longitude) &&

                report.latitude >= -90 &&

                report.latitude <= 90 &&

                report.longitude >= -180 &&

                report.longitude <= 180

            );

    }, [reports]);


    // Generate areas based on location and priority
    const reportAreas = useMemo(() => {

        return groupReportsByArea(validReports);

    }, [validReports]);


    return (

        <div className="statistics-report-map">

            <MapContainer

                center={DEFAULT_POSITION}

                zoom={15}

                maxZoom={20}

                scrollWheelZoom={expanded}

                dragging={expanded}

                doubleClickZoom={expanded}

                touchZoom={expanded}

                zoomControl={expanded}

                keyboard={expanded}

                boxZoom={expanded}

                style={{

                    height: "100%",

                    width: "100%"

                }}

            >


                {/* OpenStreetMap */}
                <TileLayer

                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

                    url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"

                    maxNativeZoom={19}

                />


                {/* Automatically adjust map coverage */}
                <MapBoundsUpdater

                    areas={reportAreas}

                    expanded={expanded}

                />


                {/* Render geographic priority areas */}
                {reportAreas.map(area => {

                    const color =
                        PRIORITY_COLORS[area.priority] ||
                        PRIORITY_COLORS.unknown;


                    const priorityLabel =
                        PRIORITY_LABELS[area.priority] ||
                        "Unspecified";


                    return (

                        <Circle

                            key={area.id}

                            center={[

                                area.latitude,

                                area.longitude

                            ]}

                            radius={area.radius}

                            interactive={expanded}

                            pathOptions={{

                                color: color,

                                fillColor: color,

                                fillOpacity: 0.25,

                                opacity: 0.85,

                                weight: 2

                            }}

                        >


                            {/* Only show popups in expanded map */}
                            {expanded && (

                                <Popup maxWidth={300}>

                                    <div className="statistics-map-popup">


                                        {/* Area Heading */}
                                        <h3 style={{ color }}>

                                            {priorityLabel} Report Area

                                        </h3>


                                        {/* Number of Active Reports */}
                                        <p>

                                            <strong>
                                                Active Reports:
                                            </strong>{" "}

                                            {area.count}

                                        </p>


                                        {/* Area Priority */}
                                        <p>

                                            <strong>
                                                Area Priority:
                                            </strong>{" "}

                                            <span style={{ color }}>

                                                {priorityLabel}

                                            </span>

                                        </p>


                                        {/* Geographic Coverage */}
                                        <p>

                                            <strong>
                                                Coverage Radius:
                                            </strong>{" "}

                                            {Math.round(area.radius)} meters

                                        </p>


                                        <hr />


                                        {/* Reports within this area */}
                                        <strong>

                                            Active reports in this area

                                        </strong>


                                        <div className="statistics-area-report-list">


                                            {area.reports.map(report => (

                                                <div

                                                    className="statistics-area-report-item"

                                                    key={report.id}

                                                >


                                                    {/* Report Title */}
                                                    <h4>

                                                        {report.report_number != null

                                                            ? `#${report.report_number} — `

                                                            : ""

                                                        }

                                                        {report.title}

                                                    </h4>


                                                    {/* Report Type */}
                                                    <p>

                                                        {

                                                            REPORT_TYPE_LABELS[
                                                                report.report_type
                                                            ] ||

                                                            report.report_type

                                                        }

                                                    </p>


                                                    {/* Report Category */}
                                                    <p>

                                                        <strong>
                                                            Category:
                                                        </strong>{" "}

                                                        {

                                                            report.category ||

                                                            "Uncategorized"

                                                        }

                                                    </p>


                                                    {/* Report Status */}
                                                    <p>

                                                        <strong>
                                                            Status:
                                                        </strong>{" "}

                                                        {

                                                            STATUS_LABELS[
                                                                report.status
                                                            ] ||

                                                            "Unknown"

                                                        }

                                                    </p>


                                                    {/* Report Priority */}
                                                    <p>

                                                        <strong>
                                                            Priority:
                                                        </strong>{" "}

                                                        <span style={{ color }}>

                                                            {

                                                                PRIORITY_LABELS[
                                                                    report.priority
                                                                ] ||

                                                                "Unspecified"

                                                            }

                                                        </span>

                                                    </p>


                                                    {/* Report Location */}
                                                    <p>

                                                        <strong>
                                                            Location:
                                                        </strong>{" "}

                                                        {

                                                            report.location ||

                                                            "Not available"

                                                        }

                                                    </p>


                                                    {/* Submission Date */}
                                                    <p>

                                                        <strong>
                                                            Submitted:
                                                        </strong>{" "}

                                                        {

                                                            formatDate(
                                                                report.created_at
                                                            )

                                                        }

                                                    </p>


                                                </div>

                                            ))}


                                        </div>

                                    </div>

                                </Popup>

                            )}

                        </Circle>

                    );

                })}


                {/* Center marker for every geographic area */}
                {reportAreas.map(area => {

                    const color =
                        PRIORITY_COLORS[area.priority] ||
                        PRIORITY_COLORS.unknown;


                    return (

                        <CircleMarker

                            key={`center-${area.id}`}

                            center={[

                                area.latitude,

                                area.longitude

                            ]}

                            radius={4}

                            interactive={false}

                            pathOptions={{

                                color: color,

                                fillColor: color,

                                fillOpacity: 1,

                                weight: 1

                            }}

                        />

                    );

                })}


            </MapContainer>


            {/* Empty Map State */}
            {reportAreas.length === 0 && (

                <p className="statistics-map-empty">

                    No active report locations available.

                </p>

            )}


        </div>

    );
}