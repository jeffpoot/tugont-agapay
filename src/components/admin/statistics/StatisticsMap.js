"use client";

import { useEffect, useMemo, useRef } from "react";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { getReportReference } from "@/lib/reports/reportSearch";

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


// Build popup content using text nodes, never untrusted HTML.
function buildAreaPopup(area, color) {
    const root = document.createElement("div");
    root.className = "statistics-map-popup";
    function add(parent, tag, value, className) {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (value != null) el.textContent = String(value);
        parent.appendChild(el);
        return el;
    }
    function field(parent, label, value) {
        const row = add(parent, "p");
        add(row, "strong", label + ": ");
        row.appendChild(document.createTextNode(String(value ?? "Not available")));
    }
    const priority = PRIORITY_LABELS[area.priority] || "Unspecified";
    add(root, "h3", `${priority} Report Area`).style.color = color;
    field(root, "Active Reports", area.count);
    field(root, "Area Priority", priority);
    field(root, "Coverage Radius", `${Math.round(area.radius)} meters`);
    add(root, "hr");
    add(root, "strong", "Active reports in this area");
    const list = add(root, "div", null, "statistics-area-report-list");
    for (const report of area.reports) {
        const item = add(list, "div", null, "statistics-area-report-item");
        add(
            item,
            "h4",
            `${getReportReference(report)} — ${report.title || "Untitled report"}`
        );        
        add(item, "p", REPORT_TYPE_LABELS[report.report_type] || report.report_type || "Unknown");
        field(item, "Category", report.category || "Uncategorized");
        field(item, "Status", STATUS_LABELS[report.status] || "Unknown");
        field(item, "Priority", PRIORITY_LABELS[report.priority] || "Unspecified");
        field(item, "Location", report.location || "Not available");
        field(item, "Submitted", formatDate(report.created_at));
    }
    return root;
}

const EMPTY_REPORTS = [];

export default function StatisticsMap({ reports = EMPTY_REPORTS, expanded = false }) {
    const hostRef = useRef(null);
    const mapRef = useRef(null);
    const layersRef = useRef(null);
    const validReports = useMemo(() => reports.filter(report => {
        const status = normalizeStatus(report.status);
        return (status === "pending" || status === "in_progress") &&
            report.latitude != null && report.longitude != null &&
            String(report.latitude).trim() !== "" && String(report.longitude).trim() !== "";
    }).map(report => ({ ...report, latitude: Number(report.latitude), longitude: Number(report.longitude),
        priority: normalizePriority(report.priority), status: normalizeStatus(report.status)
    })).filter(report => Number.isFinite(report.latitude) && Number.isFinite(report.longitude) &&
        Math.abs(report.latitude) <= 90 && Math.abs(report.longitude) <= 180), [reports]);
    const reportAreas = useMemo(() => groupReportsByArea(validReports), [validReports]);

    // Each effect setup owns a fresh DOM node and exactly one map instance.
    useEffect(() => {
        const host = hostRef.current;
        if (!host) return;
        const container = document.createElement("div");
        container.style.cssText = "width:100%;height:100%;";
        host.appendChild(container);
        const map = L.map(container, {
            center: DEFAULT_POSITION, zoom: 15, maxZoom: 20,
            scrollWheelZoom: expanded, dragging: expanded, doubleClickZoom: expanded,
            touchZoom: expanded, zoomControl: expanded, keyboard: expanded, boxZoom: expanded
        });
        mapRef.current = map;
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxNativeZoom: 19, maxZoom: 20
        }).addTo(map);
        layersRef.current = L.layerGroup().addTo(map);
        let disposed = false;
        let frame = 0;
        const resize = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                if (!disposed && mapRef.current === map && container.isConnected && container.clientWidth && container.clientHeight) {
                    map.invalidateSize({ pan: false, animate: false });
                }
            });
        };
        const observer = new ResizeObserver(resize);
        observer.observe(host);
        resize();
        return () => {
            disposed = true;
            observer.disconnect();
            cancelAnimationFrame(frame);
            if (mapRef.current === map) {
                mapRef.current = null;
                layersRef.current = null;
            }
            map.remove();
            container.remove();
        };
    }, [expanded]);

    // Refresh report overlays without recreating the tile layer or map.
    useEffect(() => {
        const map = mapRef.current;
        const layers = layersRef.current;
        if (!map || !layers) return;
        layers.clearLayers();
        const bounds = L.latLngBounds([]);
        for (const area of reportAreas) {
            const center = L.latLng(area.latitude, area.longitude);
            const color = PRIORITY_COLORS[area.priority] || PRIORITY_COLORS.unknown;
            const circle = L.circle(center, { radius: area.radius, interactive: expanded,
                color, fillColor: color, fillOpacity: 0.25, opacity: 0.85, weight: 2 }).addTo(layers);
            if (expanded) circle.bindPopup(() => buildAreaPopup(area, color), { maxWidth: 300 });
            bounds.extend(center.toBounds(area.radius * 2));
        }
        for (const area of reportAreas) {
            const color = PRIORITY_COLORS[area.priority] || PRIORITY_COLORS.unknown;
            L.circleMarker([area.latitude, area.longitude], { radius: 4, interactive: false,
                color, fillColor: color, fillOpacity: 1, weight: 1 }).addTo(layers);
        }
        const frame = requestAnimationFrame(() => {
            if (mapRef.current !== map || !map.getContainer().isConnected) return;
            map.invalidateSize({ pan: false, animate: false });
            if (bounds.isValid()) map.fitBounds(bounds, { padding: expanded ? [45,45] : [25,25], maxZoom: 17, animate: false });
            else map.setView(DEFAULT_POSITION, 15, { animate: false });
        });
        return () => cancelAnimationFrame(frame);
    }, [reportAreas, expanded]);

    return (
        <div className="statistics-report-map">
            <div ref={hostRef} style={{ width: "100%", height: "100%" }} />
            {reportAreas.length === 0 && <p className="statistics-map-empty">No active report locations available.</p>}
        </div>
    );
}
