
"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faArrowLeft,
    faEnvelope,
    faLocationDot,
    faPhone,
    faUsers,
    faTriangleExclamation,
    faEye,
    faSearch,
    faFilter,
    faCalendar
} from "@fortawesome/free-solid-svg-icons";

export default function ResidentProfileModal({
    resident,
    onClose,
    onViewDetails
}) {
    const supabase = useMemo(() => createClient(), []);

    const [reports, setReports] = useState([]);
    const [loadingReports, setLoadingReports] = useState(true);
    const [reportError, setReportError] = useState("");

    const [searchTerm, setSearchTerm] = useState("");
    const [typeFilter, setTypeFilter] = useState("all");

    const residentId = resident?.id;

    const isOfficial =
        ["admin", "super_admin"].includes(
            resident?.role
        );

    const accountType =

        resident?.role === "super_admin"

            ? "Super Admin"

            : resident?.role === "admin"

                ? "Barangay Official"

                : "Registered Resident";

    const fullName = [
        resident?.first_name,
        resident?.last_name
    ]
        .filter(Boolean)
        .join(" ")
        .trim();

    const displayName = fullName || resident?.full_name || "Resident";

    /* ============================================================
    FETCH SUBMITTED REPORTS
    ============================================================ */

    useEffect(() => {

        let cancelled = false;

        async function loadReports() {

            setLoadingReports(true);
            setReportError("");
            setReports([]);

            try {

                if (!residentId) {

                    throw new Error(
                        "User account ID is missing."
                    );

                }

                const PAGE_SIZE = 500;

                let offset = 0;
                let allReports = [];

                while (true) {

                    let query = supabase
                        .from("reports")
                        .select("*")
                        .is("archived_at", null);

                    if (isOfficial) {

                        /* Official-created walk-in reports */

                        query = query

                            .eq("submitted_by", residentId)

                            .eq("submission_source", "walk_in");

                    } else {

                        /* Resident-created online reports */

                        query = query
                            .eq("resident_id", residentId)
                            .eq("submission_source", "online");

                    }

                    const {
                        data,
                        error
                    } = await query

                        .order("created_at", {
                            ascending: false
                        })

                        .order("id", {
                            ascending: true
                        })

                        .range(
                            offset,
                            offset + PAGE_SIZE - 1
                        );

                    if (error) throw error;

                    const batch = data || [];

                    allReports = [
                        ...allReports,
                        ...batch
                    ];

                    if (batch.length < PAGE_SIZE) {
                        break;
                    }

                    offset += PAGE_SIZE;

                }

                if (!cancelled) {

                    setReports(allReports);

                }

            } catch (error) {

                console.error(
                    "User reports loading error:",
                    error
                );

                if (!cancelled) {

                    setReportError(
                        "Unable to load submitted reports."
                    );

                }

            } finally {

                if (!cancelled) {

                    setLoadingReports(false);

                }

            }

        }

        loadReports();

        return () => {

            cancelled = true;

        };

    }, [
        supabase,
        residentId,
        isOfficial
    ]);

    // Report counts
    const communityReports = reports.filter(
        (report) => report.report_type === "community_complaint"
    );

    const disasterReports = reports.filter(
        (report) => report.report_type === "disaster_report"
    );

    // Search and filter
    const filteredReports = useMemo(() => {
        return reports.filter((report) => {
            const matchesType =
                typeFilter === "all" ||
                report.report_type === typeFilter;

            const searchableText = [
                report.title,
                report.category,
                report.description,
                report.location,
                report.report_number
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            const matchesSearch = searchableText.includes(
                searchTerm.trim().toLowerCase()
            );

            return matchesType && matchesSearch;
        });
    }, [reports, searchTerm, typeFilter]);

    const filteredCommunityReports = filteredReports.filter(
        (report) => report.report_type === "community_complaint"
    );

    const filteredDisasterReports = filteredReports.filter(
        (report) => report.report_type === "disaster_report"
    );

    function formatDate(date) {
        if (!date) return "No date";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "No date";
        }

        return parsedDate.toLocaleDateString("en-PH", {
            month: "2-digit",
            day: "2-digit",
            year: "numeric"
        });
    }

    function getStatusLabel(status) {
        const labels = {
            pending: "Pending",
            in_progress: "In Progress",
            resolved: "Resolved",
            rejected: "Rejected"
        };

        return labels[status] || status || "Unknown";
    }

    function getPriorityLabel(priority) {
        const labels = {
            urgent: "Urgent",
            attention_needed: "Attention Needed",
            non_urgent: "Non-Urgent"
        };

        return labels[priority] || priority || "Not specified";
    }

    function getReportTypeLabel(type) {
        if (type === "disaster_report") {
            return "Disaster Reports";
        }

        return "Community Complaints";
    }

    function getReportTypeIcon(type) {
        if (type === "disaster_report") {
            return faTriangleExclamation;
        }

        return faUsers;
    }

    function handleViewDetails(report) {
        onViewDetails?.(report);
    }

    function renderReportCard(report) {
        return (
            <div className="resident-profile-report-card" key={report.id}>

                <div className="resident-profile-report-information">

                    <h4>
                        {report.title || "Untitled Report"}
                    </h4>

                    <div className="resident-profile-report-meta">
                        <span className={`report-status status-${report.status}`}>
                            {getStatusLabel(report.status)}
                        </span>

                        <span className={`report-priority priority-${report.priority}`}>
                            {getPriorityLabel(report.priority)}
                        </span>
                    </div>

                    <p className="resident-profile-report-date">
                        <FontAwesomeIcon icon={faCalendar} />
                        {formatDate(report.created_at)}
                    </p>

                </div>

                <button
                    type="button"
                    className="resident-profile-view-details-button"
                    onClick={() => handleViewDetails(report)}
                >
                    <FontAwesomeIcon icon={faEye} />
                    View Details
                </button>

            </div>
        );
    }

    function renderReportSection(title, type, sectionReports) {
        return (
            <section className="resident-profile-report-section" key={type}>

                <div className="resident-profile-report-section-header">

                    <div className="resident-profile-report-section-title">
                        <FontAwesomeIcon icon={getReportTypeIcon(type)} />
                        <h3>{title}</h3>
                    </div>

                    <span className="resident-profile-report-total">
                        Total: {sectionReports.length}
                    </span>

                </div>

                <div className="resident-profile-report-list">

                    {sectionReports.length > 0 ? (
                        sectionReports.map(renderReportCard)
                    ) : (
                        <p className="resident-profile-empty-reports">
                            No {title.toLowerCase()} found.
                        </p>
                    )}

                </div>

            </section>
        );
    }

    return (
        <div
            className="resident-profile-modal-overlay"
            onClick={(e) => {
                if (e.target === e.currentTarget) {
                    onClose?.();
                }
            }}
        >

            <div className="resident-profile-modal">

                {/* Header */}
                <div className="resident-profile-modal-header">

                    <button
                        type="button"
                        className="resident-profile-back-button"
                        onClick={onClose}
                    >
                        <FontAwesomeIcon icon={faArrowLeft} />
                    </button>

                    <div>
                        <h2>Resident's Profile</h2>
                        <p>
                            View user information and all submitted reports
                        </p>
                    </div>

                </div>

                {/* Main Content */}
                <div className="resident-profile-modal-content">

                    {/* Resident Information */}
                    <aside className="resident-profile-information">

                        <div className="resident-profile-avatar-container">

                            <img
                                src={
                                    resident?.profile_photo_url ||
                                    "/images/default_profile.jpg"
                                }
                                alt={`${displayName}'s profile`}
                                className="resident-profile-avatar"
                                onError={(e) => {
                                    e.currentTarget.src =
                                        "/images/default_profile.jpg";
                                }}
                            />

                            <span className="resident-profile-active-indicator" />

                        </div>

                        <h3>{displayName}</h3>

                        <div className="resident-profile-contact-list">

                            <div className="resident-profile-contact-item">
                                <FontAwesomeIcon icon={faEnvelope} />
                                <span>
                                    {resident?.email || "No email provided"}
                                </span>
                            </div>

                            <div className="resident-profile-contact-item">
                                <FontAwesomeIcon icon={faLocationDot} />
                                <span>
                                    {resident?.address || "No address provided"}
                                </span>
                            </div>

                            <div className="resident-profile-contact-item">
                                <FontAwesomeIcon icon={faPhone} />
                                <span>
                                    {resident?.phone_number || "No phone number"}
                                </span>
                            </div>

                        </div>

                    </aside>

                    {/* Resident Reports */}
                    <main className="resident-profile-reports-container">

                        {/* Search and Filter */}
                        <div className="resident-profile-report-toolbar">

                            <div className="resident-profile-search">

                                <input
                                    type="text"
                                    placeholder="Search reports..."
                                    value={searchTerm}
                                    onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                    }
                                />

                                <FontAwesomeIcon icon={faSearch} />

                            </div>

                            <div className="resident-profile-filter">

                                <select
                                    value={typeFilter}
                                    onChange={(e) =>
                                        setTypeFilter(e.target.value)
                                    }
                                >
                                    <option value="all">All Types</option>
                                    <option value="community_complaint">
                                        Community Complaints
                                    </option>
                                    <option value="disaster_report">
                                        Disaster Reports
                                    </option>
                                </select>

                                <FontAwesomeIcon icon={faFilter} />

                            </div>

                        </div>

                        {/* Loading */}
                        {loadingReports && (
                            <div className="resident-profile-loading">
                                Loading resident reports...
                            </div>
                        )}

                        {/* Error */}
                        {!loadingReports && reportError && (
                            <div className="resident-profile-error">
                                {reportError}
                            </div>
                        )}

                        {/* Reports */}
                        {!loadingReports && !reportError && (
                            <div className="resident-profile-report-groups">

                                {(typeFilter === "all" ||
                                    typeFilter === "community_complaint") &&
                                    renderReportSection(
                                        "Community Complaints",
                                        "community_complaint",
                                        filteredCommunityReports
                                    )
                                }

                                {(typeFilter === "all" ||
                                    typeFilter === "disaster_report") &&
                                    renderReportSection(
                                        "Disaster Reports",
                                        "disaster_report",
                                        filteredDisasterReports
                                    )
                                }

                            </div>
                        )}

                    </main>

                </div>

            </div>

        </div>
    );
}
