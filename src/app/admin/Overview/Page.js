
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faClock,
    faSpinner,
    faCircleCheck,
    faFileCircleXmark,
    faMagnifyingGlass
} from "@fortawesome/free-solid-svg-icons";

// Reusable Components
import AssignedReportCard from "@/components/AssignedReportCard";
import CompactReportCard from "@/components/CompactReportCard";
import RecentReports from "@/components/RecentReports";

export default function Overview() {

    // Sample Report Statistics
    const reportStats = [
        {
            label: "Pending",
            count: 12,
            icon: faClock,
            className: "pending"
        },
        {
            label: "In Progress",
            count: 32,
            icon: faSpinner,
            className: "in-progress"
        },
        {
            label: "Resolved",
            count: 56,
            icon: faCircleCheck,
            className: "resolved"
        },
        {
            label: "Rejected",
            count: 5,
            icon: faFileCircleXmark,
            className: "rejected"
        }
    ];

    // Sample Cases
    const communityComplaints = [
        {
            id: 1,
            title: "Street Light not Working on JP Rizal St.",
            status: "in_progress",
            priority: "urgent",
            assigned_official: "Juan Dela Cruz",
            created_at: "2026-09-22"
        },
        {
            id: 2,
            title: "Street Light not Working on JP Rizal St.",
            status: "pending",
            priority: "non_urgent",
            assigned_official: null,
            created_at: "2026-09-22"
        }
    ];

    const disasterReports = [
        {
            id: 3,
            title: "Flooding on MH Del Pilar St.",
            status: "pending",
            priority: "non_urgent",
            assigned_official: null,
            created_at: "2026-09-22"
        }
    ];

    // Sample Current Cases
    const currentCases = [
        {
            id: 4,
            title: "Street Light not Working on JP Rizal St.",
            status: "in_progress",
            priority: "urgent",
            created_at: "2026-09-22",
            location: "JP Rizal St., Silang, Cavite",
            description: "The street light is currently not working."
        },
        {
            id: 5,
            title: "Flooding on MH Del Pilar St.",
            status: "in_progress",
            priority: "urgent",
            created_at: "2026-09-22",
            location: "MH Del Pilar St., Silang, Cavite",
            description: "Our street is experiencing severe flooding."
        }
    ];

    // Sample Recent Reports
    const recentReports = [
        {
            id: 6,
            report_number: "001",
            title: "Flooding on MH Del Pilar St.",
            status: "pending",
            priority: "urgent",
            created_at: "2026-09-22",
            location: "MH Del Pilar St., Silang, Cavite",
            description: "Our street is experiencing severe flooding for several days."
        },
        {
            id: 7,
            report_number: "002",
            title: "Flooding on MH Del Pilar St.",
            status: "pending",
            priority: "urgent",
            created_at: "2026-09-22",
            location: "MH Del Pilar St., Silang, Cavite",
            description: "The water is not draining properly because the drainage is blocked."
        }
    ];

    return (
        <main className="admin-overview-page">

            {/* Welcome Header */}
            <section className="overview-welcome-container">
                <h1>Kamusta, Brgy. Off. Name</h1>
                <p>
                    Manage your community reports and monitor their progress.
                </p>

                {/* Report Statistics */}
                <div className="overview-statistics">

                    {reportStats.map((stat) => (
                        <div
                            className={`overview-stat-card ${stat.className}`}
                            key={stat.label}
                        >
                            <FontAwesomeIcon icon={stat.icon} />

                            <div>
                                <p>{stat.label}</p>
                                <h2>{stat.count}</h2>
                            </div>
                        </div>
                    ))}

                </div>
            </section>


            {/* Cases and Current Cases */}
            <section className="overview-cases-layout">

                {/* Cases Section */}
                <div className="overview-cases-container">

                    <div className="overview-section-header">
                        <h2>Cases</h2>

                        <div className="overview-search">
                            <input
                                type="text"
                                placeholder="Search..."
                            />
                            <FontAwesomeIcon icon={faMagnifyingGlass} />
                        </div>
                    </div>

                    {/* Case Categories */}
                    <div className="overview-case-categories">

                        {/* Community Complaints */}
                        <div className="overview-case-category">

                            <h3>Community Complaints</h3>

                            <div className="overview-case-list">

                                {communityComplaints.map((report) => (
                                    <AssignedReportCard
                                        key={report.id}
                                        report={report}
                                    />
                                ))}

                            </div>

                        </div>


                        {/* Disaster Reports */}
                        <div className="overview-case-category">

                            <h3>Disaster Reports</h3>

                            <div className="overview-case-list">

                                {disasterReports.map((report) => (
                                    <AssignedReportCard
                                        key={report.id}
                                        report={report}
                                    />
                                ))}

                            </div>

                        </div>

                    </div>

                </div>


                {/* Current Cases Section */}
                <div className="overview-current-cases-container">

                    <div className="overview-section-header">
                        <h2>Current Cases</h2>

                        <div className="overview-search">
                            <input
                                type="text"
                                placeholder="Search..."
                            />
                            <FontAwesomeIcon icon={faMagnifyingGlass} />
                        </div>
                    </div>

                    <div className="overview-current-cases-count">
                        Total Cases: <span>{currentCases.length}</span>
                    </div>

                    <div className="overview-current-cases-list">

                        {currentCases.map((report) => (
                            <CompactReportCard
                                key={report.id}
                                report={report}
                            />
                        ))}

                    </div>

                </div>

            </section>


            {/* Recent Filed Complaints / Reports */}
            <section className="overview-recent-reports-container">

                <div className="overview-section-header">
                    <h2>Recent Filed Complaints / Reports</h2>
                </div>

                <div className="overview-recent-reports-list">

                    {recentReports.map((report) => (
                        <RecentReports
                            key={report.id}
                            report={report}
                        />
                    ))}

                </div>

            </section>

        </main>
    );
}
