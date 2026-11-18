
"use client";
import "../../style/admin.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faFileLines,
    faUser,
    faTriangleExclamation,
    faCircleCheck,
    faClock,
    faSpinner,
    faFileCircleXmark,
    faLocationDot
} from "@fortawesome/free-solid-svg-icons";

export default function Statistics() {

    // Sample Summary Data
    const summaryCards = [
        {
            title: "Total Reports",
            value: 37,
            description: "In the last six months",
            icon: faFileLines,
            className: "total-reports"
        },
        {
            title: "Community Complaints",
            value: 25,
            description: "67% of the total reports",
            icon: faUser,
            className: "community-reports"
        },
        {
            title: "Disaster Reports",
            value: 12,
            description: "32% of the total reports",
            icon: faTriangleExclamation,
            className: "disaster-reports"
        },
        {
            title: "Resolved Rate",
            value: "81%",
            description: "Of complaints filed",
            icon: faCircleCheck,
            className: "resolved-rate"
        }
    ];

    // Sample Report Status Data
    const reportStatuses = [
        {
            label: "Resolved",
            count: 30,
            icon: faCircleCheck,
            className: "resolved"
        },
        {
            label: "Pending",
            count: 5,
            icon: faClock,
            className: "pending"
        },
        {
            label: "In Progress",
            count: 11,
            icon: faSpinner,
            className: "in-progress"
        },
        {
            label: "Rejected",
            count: 2,
            icon: faFileCircleXmark,
            className: "rejected"
        }
    ];

    // Sample Monthly Report Data
    const monthlyReports = [
        { month: "Jan", count: 10 },
        { month: "Feb", count: 16 },
        { month: "Mar", count: 24 },
        { month: "Apr", count: 20 },
        { month: "May", count: 12 },
        { month: "Jun", count: 21 },
        { month: "Jul", count: 31 },
        { month: "Aug", count: 20 },
        { month: "Sept", count: 4 }
    ];

    // Sample Category Data
    const reportCategories = [
        { category: "Road/Infrastructure", count: 8 },
        { category: "Flooding", count: 7 },
        { category: "Garbage", count: 5 },
        { category: "Landslide", count: 4 },
        { category: "Typhoon", count: 4 },
        { category: "Fallen Trees", count: 3 },
        { category: "Fire Hazards", count: 2 }
    ];

    return (
        <main className="statistics-page">

            {/* Summary Cards */}
            <section className="statistics-summary">

                {summaryCards.map((card) => (
                    <div
                        className={`statistics-summary-card ${card.className}`}
                        key={card.title}
                    >

                        <div className="statistics-summary-icon">
                            <FontAwesomeIcon icon={card.icon} />
                        </div>

                        <div className="statistics-summary-information">
                            <p>{card.title}</p>
                            <h2>{card.value}</h2>
                            <span>{card.description}</span>
                        </div>

                    </div>
                ))}

            </section>


            {/* Report Overview */}
            <section className="statistics-overview">

                <h2>Overview</h2>

                <div className="statistics-overview-content">

                    {/* Status Counts */}
                    <div className="statistics-status-list">

                        {reportStatuses.map((status) => (
                            <div
                                className={`statistics-status-item ${status.className}`}
                                key={status.label}
                            >

                                <FontAwesomeIcon icon={status.icon} />

                                <span>{status.label}</span>

                                <strong>{status.count}</strong>

                            </div>
                        ))}

                    </div>


                    {/* Donut Chart Placeholder */}
                    <div className="statistics-donut-container">

                        <div className="statistics-donut-chart">
                            <div className="statistics-donut-center">
                                <strong>48</strong>
                                <span>Total</span>
                            </div>
                        </div>

                    </div>

                </div>

            </section>


            {/* Complaint / Report Locations */}
            <section className="statistics-location-section">

                <div className="statistics-location-legend">

                    <h2>Complaint / Report Locations</h2>

                    <div className="location-legend-item non-urgent">
                        <span></span>
                        <p>Non-Urgent</p>
                    </div>

                    <div className="location-legend-item attention-needed">
                        <span></span>
                        <p>Attention Needed</p>
                    </div>

                    <div className="location-legend-item urgent">
                        <span></span>
                        <p>Urgent</p>
                    </div>

                </div>


                {/* Map Placeholder */}
                <div className="statistics-map-container">

                    <div className="statistics-map-placeholder">
                        <FontAwesomeIcon icon={faLocationDot} />
                        <p>Report Location Map</p>
                    </div>

                </div>

            </section>


            {/* Monthly Submitted Reports */}
            <section className="statistics-monthly-section">

                <h2>Submitted Report</h2>

                {/* Chart Placeholder */}
                <div className="statistics-line-chart">

                    <div className="statistics-chart-y-axis">
                        <span>40</span>
                        <span>30</span>
                        <span>20</span>
                        <span>10</span>
                        <span>0</span>
                    </div>

                    <div className="statistics-chart-content">

                        <div className="statistics-chart-grid">

                            {monthlyReports.map((item) => (
                                <div
                                    className="statistics-chart-column"
                                    key={item.month}
                                >

                                    <div
                                        className="statistics-chart-bar"
                                        style={{
                                            height: `${(item.count / 40) * 100}%`
                                        }}
                                    />

                                    <span>{item.month}</span>

                                </div>
                            ))}

                        </div>

                    </div>

                </div>

            </section>


            {/* Reports by Category */}
            <section className="statistics-category-section">

                <h2>Reports by Category</h2>

                <div className="statistics-category-list">

                    {reportCategories.map((item) => (

                        <div
                            className="statistics-category-item"
                            key={item.category}
                        >

                            <span className="statistics-category-name">
                                {item.category}
                            </span>

                            <div className="statistics-category-bar">
                                <div
                                    style={{
                                        width: `${(item.count / 10) * 100}%`
                                    }}
                                />
                            </div>

                            <strong>{item.count}</strong>

                        </div>

                    ))}

                </div>

            </section>

        </main>
    );
}
