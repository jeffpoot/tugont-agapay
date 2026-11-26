
"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faArrowLeft,
    faUsers,
    faTriangleExclamation,
    faEnvelope,
    faLocationDot,
    faPhone,
    faCalendarDays,
    faEye,
    faClock,
    faCircleCheck,
    faMagnifyingGlass
} from "@fortawesome/free-solid-svg-icons";

export default function ResidentProfile() {

    // Sample Resident Information
    const resident = {
        full_name: "Juan Dela Cruz",
        email: "juandelacruz@gmail.com",
        address: "Baybay St. Sabutan Silang Cavite",
        phone_number: "0912 345 6789",
        profile_image: "/images/default-profile.png"
    };

    // Sample Community Complaints
    const communityComplaints = [
        {
            id: 1,
            title: "Street Light not Working on JP Rizal St",
            status: "in_progress",
            priority: "urgent",
            created_at: "2026-09-22"
        },
        {
            id: 2,
            title: "Sidewalk Improvement at Sabutan Ele...",
            status: "resolved",
            priority: null,
            created_at: "2026-09-22"
        },
        {
            id: 3,
            title: "Garbage Accumulation near Sikap Ville...",
            status: "pending",
            priority: null,
            created_at: "2026-09-22"
        }
    ];

    // Sample Disaster Reports
    const disasterReports = [
        {
            id: 4,
            title: "Flooding near Paliparan Road, Sabutan",
            status: "pending",
            priority: "urgent",
            created_at: "2026-09-22"
        },
        {
            id: 5,
            title: "Residential fire near Piela-Road Sabu...",
            status: "in_progress",
            priority: "urgent",
            created_at: "2026-09-22"
        },
        {
            id: 6,
            title: "Landslide near Tibagan Road Sabutan",
            status: "resolved",
            priority: null,
            created_at: "2026-09-22"
        }
    ];

    // Format Report Date
    function formatDate(date) {
        return new Date(date).toLocaleDateString("en-PH", {
            month: "2-digit",
            day: "2-digit",
            year: "numeric"
        });
    }

    // Status Labels
    const statusLabels = {
        pending: "Pending",
        in_progress: "In Progress",
        rejected: "Rejected",
        resolved: "Resolved"
    };

    // Reusable Report List
    function ReportList({ reports }) {
        return (
            <div className="resident-report-list">

                {reports.map((report) => (
                    <article
                        className="resident-report-card"
                        key={report.id}
                    >

                        {/* Report Information */}
                        <div className="resident-report-information">

                            <h3>{report.title}</h3>

                            <p className="resident-report-date">
                                <FontAwesomeIcon icon={faCalendarDays} />
                                {formatDate(report.created_at)}
                            </p>

                        </div>

                        {/* Report Labels */}
                        <div className="resident-report-labels">

                            <span className={`report-status status-${report.status}`}>
                                <FontAwesomeIcon
                                    icon={
                                        report.status === "resolved"
                                            ? faCircleCheck
                                            : faClock
                                    }
                                />
                                {statusLabels[report.status] || report.status}
                            </span>

                            {report.priority && (
                                <span className={`report-priority priority-${report.priority}`}>
                                    <FontAwesomeIcon icon={faTriangleExclamation} />
                                    {report.priority === "urgent" ? "Urgent" : "Non-Urgent"}
                                </span>
                            )}

                        </div>

                        {/* View Details */}
                        <button
                            type="button"
                            className="resident-view-details-bttn"
                        >
                            <FontAwesomeIcon icon={faEye} />
                            View Details
                        </button>

                    </article>
                ))}

            </div>
        );
    }

    return (
        <main className="resident-profile-page">

            {/* Page Header */}
            <div className="resident-profile-header">

                <button
                    type="button"
                    className="resident-profile-back-bttn"
                >
                    <FontAwesomeIcon icon={faArrowLeft} />
                    Resident's Profile
                </button>

                <p>View user information and all submitted reports.</p>
            </div>

            <div className="admin-resident-profile-search">
                <input
                    type="text"
                    placeholder="Search..."
                />
                <FontAwesomeIcon icon={faMagnifyingGlass} />
            </div>
    

            {/* Main Profile Layout */}
            <div className="resident-profile-layout">

                {/* Resident Information Sidebar */}
                <aside className="resident-profile-sidebar">

                    {/* Profile Image */}
                    <div className="resident-profile-avatar-container">

                        <img
                            src={resident.profile_image}
                            alt="Resident Profile"
                            className="resident-profile-avatar"
                        />

                        <span className="resident-profile-online-indicator"></span>

                    </div>

                    {/* Resident Name */}
                    <h2>{resident.full_name}</h2>


                    {/* Resident Details */}
                    <div className="resident-profile-details">

                        <div>
                            <FontAwesomeIcon icon={faEnvelope} />
                            <span>{resident.email}</span>
                        </div>

                        <div>
                            <FontAwesomeIcon icon={faLocationDot} />
                            <span>{resident.address}</span>
                        </div>

                        <div>
                            <FontAwesomeIcon icon={faPhone} />
                            <span>{resident.phone_number}</span>
                        </div>

                    </div>

                </aside>


                {/* Submitted Reports */}
                <section className="resident-profile-reports">
                    
                    <br/>
                    {/* Community Complaints */}
                    <div className="resident-report-section">

                        <div className="resident-report-section-header">

                            <div className="resident-report-section-title">
                                <FontAwesomeIcon icon={faUsers} />
                                <h2>Community Complaints</h2>
                            </div>

                            <span className="resident-report-total">
                                Total: {communityComplaints.length}
                            </span>

                        </div>

                        <ReportList reports={communityComplaints} />
                    </div>

                    <br/>
                    {/* Disaster Reports */}
                    <div className="resident-report-section">

                        <div className="resident-report-section-header">

                            <div className="resident-report-section-title">
                                <FontAwesomeIcon icon={faTriangleExclamation} />
                                <h2>Disaster Reports</h2>
                            </div>

                            <span className="resident-report-total">
                                Total: {disasterReports.length}
                            </span>

                        </div>

                        <ReportList reports={disasterReports} />

                    </div>

                </section>

            </div>

        </main>
    );
}
