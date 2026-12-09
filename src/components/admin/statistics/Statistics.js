"use client";

import "@/app/style/statistics.css";
import {
    useEffect,
    useMemo,
    useState,
    useCallback
} from "react";

import AnimatedCount from "@/components/shared/AnimatedCount";

import { createClient } from "@/lib/supabase/client";
import StatisticsMapModal from "@/components/admin/statistics/StatisticsMapModal";
import StatisticsMapWrapper from "./StatisticsMapWrapper";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faFileLines,
    faUser,
    faTriangleExclamation,
    faCircleCheck,
    faClock,
    faSpinner,
    faFileCircleXmark,
    faExpand
} from "@fortawesome/free-solid-svg-icons";


// Statistics Configuration
const MONTHS_TO_DISPLAY = 6;

const STATUS_CONFIG = [
    {
        status: "resolved",
        label: "Resolved",
        icon: faCircleCheck,
        className: "resolved",
        color: "#6FA984"
    },
    {
        status: "pending",
        label: "Pending",
        icon: faClock,
        className: "pending",
        color: "#F59E35"
    },
    {
        status: "in_progress",
        label: "In Progress",
        icon: faSpinner,
        className: "in-progress",
        color: "#7DAFFF"
    },
    {
        status: "rejected",
        label: "Rejected",
        icon: faFileCircleXmark,
        className: "rejected",
        color: "#D43D3D"
    }
];


// Calculate percentage safely
function calculatePercentage(value, total) {
    if (total === 0) return 0;

    return Math.round((value / total) * 100);
}


// Get year and month using Philippine time
function getPhilippineDateParts(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    const parts = new Intl.DateTimeFormat("en-PH", {
        timeZone: "Asia/Manila",
        year: "numeric",
        month: "numeric"
    }).formatToParts(date);

    return {
        year: Number(
            parts.find(part => part.type === "year")?.value
        ),
        month: Number(
            parts.find(part => part.type === "month")?.value
        )
    };
}


// Generate month key
function getMonthKey(value) {
    const parts = getPhilippineDateParts(value);

    if (!parts) return null;

    return `${parts.year}-${String(parts.month).padStart(2, "0")}`;
}


// Generate the last six calendar months
function generateMonths(numberOfMonths) {
    const current = getPhilippineDateParts(new Date());

    return Array.from(
        { length: numberOfMonths },
        (_, index) => {

            const date = new Date(
                Date.UTC(
                    current.year,
                    current.month - 1 -
                    (numberOfMonths - 1 - index),
                    1
                )
            );

            return {
                key: `${date.getUTCFullYear()}-${String(
                    date.getUTCMonth() + 1
                ).padStart(2, "0")}`,

                month: date.toLocaleDateString("en-PH", {
                    month: "short",
                    timeZone: "UTC"
                }),

                year: date.getUTCFullYear(),

                count: 0
            };
        }
    );
}


// Get start and end of the reporting period
function getReportingPeriod(numberOfMonths) {
    const current = getPhilippineDateParts(new Date());

    const start = new Date(
        Date.UTC(
            current.year,
            current.month - numberOfMonths,
            1
        ) - (8 * 60 * 60 * 1000)
    );

    const end = new Date(
        Date.UTC(
            current.year,
            current.month,
            1
        ) - (8 * 60 * 60 * 1000)
    );

    return {
        start: start.toISOString(),
        end: end.toISOString()
    };
}


// Dynamic Donut Chart
function ReportDonutChart({ statuses, total }) {

    const radius = 70;
    const circumference = 2 * Math.PI * radius;

    let accumulatedLength = 0;

    const segments = statuses.map(status => {

        const segmentLength =
            total > 0
                ? (status.count / total) * circumference
                : 0;

        const segment = {
            ...status,
            length: segmentLength,
            offset: -accumulatedLength
        };

        accumulatedLength += segmentLength;

        return segment;
    });


    return (
        <div className="statistics-donut-container">

            <div className="statistics-donut-chart">

                <svg
                    viewBox="0 0 180 180"
                    width="180"
                    height="180"
                    role="img"
                    aria-label={`Report status chart. ${total} total reports.`}
                >

                    {/* Empty Chart Background */}
                    <circle
                        cx="90"
                        cy="90"
                        r={radius}
                        fill="none"
                        stroke="#E5E7EB"
                        strokeWidth="25"
                    />

                    {/* Dynamic Status Segments */}
                    {segments.map(segment => {

                        if (segment.count === 0) {
                            return null;
                        }

                        return (
                            <circle
                                key={segment.status}
                                cx="90"
                                cy="90"
                                r={radius}
                                fill="none"
                                stroke={segment.color}
                                strokeWidth="25"
                                strokeDasharray={
                                    `${segment.length} ${
                                        Math.max(
                                            0,
                                            circumference - segment.length
                                        )
                                    }`
                                }
                                strokeDashoffset={segment.offset}
                                transform="rotate(-90 90 90)"
                            >
                                <title>
                                    {`${segment.label}: ${segment.count}`}
                                </title>
                            </circle>
                        );
                    })}

                    {/* Total Count */}
                    <text
                        x="90"
                        y="87"
                        textAnchor="middle"
                        fontSize="22"
                        fontWeight="bold"
                        fill="currentColor"
                    >
                        {total}
                    </text>

                    <text
                        x="90"
                        y="105"
                        textAnchor="middle"
                        fontSize="12"
                        fill="currentColor"
                    >
                        Total
                    </text>

                </svg>

            </div>

        </div>
    );
}


// Dynamic Monthly Line Chart
function MonthlyReportChart({ monthlyReports }) {

    const width = 640;
    const height = 260;

    const padding = {
        top: 20,
        right: 30,
        bottom: 45,
        left: 50
    };

    const chartWidth =
        width - padding.left - padding.right;

    const chartHeight =
        height - padding.top - padding.bottom;

    const highestCount = Math.max(
        0,
        ...monthlyReports.map(item => item.count)
    );

    // Automatically scale the Y-axis
    const roughStep = Math.max(1, highestCount / 4);

    const magnitude = Math.pow(
        10,
        Math.floor(Math.log10(roughStep))
    );

    const normalizedStep = roughStep / magnitude;

    const step =
        (
            normalizedStep <= 1 ? 1 :
            normalizedStep <= 2 ? 2 :
            normalizedStep <= 5 ? 5 : 10
        ) * magnitude;

    const maximumValue = step * 4;


    // Generate Y-axis values
    const yAxisValues = Array.from(
        { length: 5 },
        (_, index) => index * step
    );


    // Convert monthly counts to SVG coordinates
    const points = monthlyReports.map((item, index) => {

        const x =
            padding.left +
            (
                monthlyReports.length > 1
                    ? index / (monthlyReports.length - 1)
                    : 0.5
            ) * chartWidth;

        const y =
            padding.top +
            chartHeight -
            (item.count / maximumValue) * chartHeight;

        return {
            ...item,
            x,
            y
        };
    });


    const linePoints = points
        .map(point => `${point.x},${point.y}`)
        .join(" ");


    return (
        <div className="statistics-line-chart">

            <svg
                viewBox={`0 0 ${width} ${height}`}
                width="100%"
                role="img"
                aria-label="Monthly submitted reports line chart"
            >

                {/* Horizontal Grid Lines */}
                {yAxisValues.map(value => {

                    const y =
                        padding.top +
                        chartHeight -
                        (value / maximumValue) * chartHeight;

                    return (
                        <g key={value}>

                            <line
                                x1={padding.left}
                                y1={y}
                                x2={width - padding.right}
                                y2={y}
                                stroke="#D6D6D6"
                                strokeWidth="1"
                                strokeDasharray="4 4"
                            />

                            <text
                                x={padding.left - 12}
                                y={y + 4}
                                fontSize="12"
                                textAnchor="end"
                                fill="currentColor"
                            >
                                {value}
                            </text>

                        </g>
                    );
                })}


                {/* Vertical Grid Lines */}
                {points.map(point => (

                    <line
                        key={`grid-${point.key}`}
                        x1={point.x}
                        y1={padding.top}
                        x2={point.x}
                        y2={height - padding.bottom}
                        stroke="#D6D6D6"
                        strokeWidth="1"
                    />

                ))}


                {/* X-axis */}
                <line
                    x1={padding.left}
                    y1={height - padding.bottom}
                    x2={width - padding.right}
                    y2={height - padding.bottom}
                    stroke="#999999"
                />


                {/* Y-axis */}
                <line
                    x1={padding.left}
                    y1={padding.top}
                    x2={padding.left}
                    y2={height - padding.bottom}
                    stroke="#999999"
                />


                {/* Dynamic Line */}
                <polyline
                    points={linePoints}
                    fill="none"
                    stroke="#517ABF"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                />


                {/* Report Count Points */}
                {points.map(point => (

                    <g key={point.key}>

                        <circle
                            cx={point.x}
                            cy={point.y}
                            r="4"
                            fill="#315A9F"
                        >
                            <title>
                                {`${point.month} ${point.year}: ${point.count} reports`}
                            </title>
                        </circle>

                        <text
                            x={point.x}
                            y={point.y - 10}
                            fontSize="12"
                            textAnchor="middle"
                            fill="currentColor"
                        >
                            {point.count}
                        </text>

                        <text
                            x={point.x}
                            y={height - padding.bottom + 22}
                            fontSize="12"
                            textAnchor="middle"
                            fill="currentColor"
                        >
                            {point.month}
                        </text>

                    </g>

                ))}

            </svg>

        </div>
    );
}


// Main Statistics Page
export default function Statistics() {

    const supabase = useMemo(
        () => createClient(),
        []
    );

    const [reports, setReports] = useState([]);
    const [reportingPeriod, setReportingPeriod] = useState(null);

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState("");

    const [showStatisticsMap, setShowStatisticsMap] = useState(false);

    // Fetch reports from Supabase
    const fetchReports = useCallback(async () => {

        setLoading(true);
        setError("");

        try {

            const { start, end } =
                getReportingPeriod(MONTHS_TO_DISPLAY);

            const pageSize = 500;

            let from = 0;

            const allReports = [];


            // Pagination prevents incomplete statistics
            // when the database contains many reports.
            while (true) {

                const { data, error: fetchError } =
                    await supabase
                        .from("reports")
                        .select(`
                            id,
                            report_number,
                            report_reference,
                            report_type,
                            title,
                            category,
                            location,
                            latitude,
                            longitude,
                            priority,
                            status,
                            created_at
                        `)
                        .is("archived_at", null)
                        .gte("created_at", start)
                        .lt("created_at", end)
                        .order("created_at", {
                            ascending: false
                        })
                        .order("id", {
                            ascending: true
                        })
                        .range(
                            from,
                            from + pageSize - 1
                        );

                if (fetchError) {
                    throw fetchError;
                }

                const page = data || [];

                allReports.push(...page);

                if (page.length < pageSize) {
                    break;
                }

                from += pageSize;
            }

            setReports(allReports);
            setReportingPeriod({ start, end });

        } catch (fetchError) {

            console.error(
                "Statistics reports fetch error:",
                fetchError
            );

            setError("Failed to load report statistics.");

            setReports([]);

        } finally {

            setLoading(false);

        }

    }, [supabase]);


    // Fetch reports when the page opens
    useEffect(() => {

        fetchReports();

    }, [fetchReports]);


    // Total Reports
    const totalReports = reports.length;


    // Community Complaints Count
    const communityComplaintsCount = useMemo(() => {

        return reports.filter(
            report =>
                report.report_type === "community_complaint"
        ).length;

    }, [reports]);


    // Disaster Reports Count
    const disasterReportsCount = useMemo(() => {

        return reports.filter(
            report =>
                report.report_type === "disaster_report"
        ).length;

    }, [reports]);


    // Resolved Reports Count
    const resolvedCount = useMemo(() => {

        return reports.filter(
            report => report.status === "resolved"
        ).length;

    }, [reports]);


    // Summary Card Percentages
    const communityPercentage = calculatePercentage(
        communityComplaintsCount,
        totalReports
    );

    const disasterPercentage = calculatePercentage(
        disasterReportsCount,
        totalReports
    );

    const resolvedRate = calculatePercentage(
        resolvedCount,
        totalReports
    );


    // Dynamic Summary Cards
    const summaryCards = [
        {
            title: "Total Reports",
            value: totalReports,
            description: "In the last six months",
            icon: faFileLines,
            className: "total-reports"
        },
        {
            title: "Community Complaints",
            value: communityComplaintsCount,
            description:
                `${communityPercentage}% of the total reports`,
            icon: faUser,
            className: "community-reports"
        },
        {
            title: "Disaster Reports",
            value: disasterReportsCount,
            description:
                `${disasterPercentage}% of the total reports`,
            icon: faTriangleExclamation,
            className: "disaster-reports"
        },
        {
            title: "Resolved Rate",
            value: `${resolvedRate}%`,
            description: "Of all submitted reports",
            icon: faCircleCheck,
            className: "resolved-rate"
        }
    ];


    // Dynamic Report Status Counts
    const reportStatuses = useMemo(() => {

        return STATUS_CONFIG.map(config => ({

            ...config,

            count: reports.filter(
                report => report.status === config.status
            ).length

        }));

    }, [reports]);


    // Monthly Submitted Reports
    const monthlyReports = useMemo(() => {

        const months = generateMonths(
            MONTHS_TO_DISPLAY
        );

        const monthlyCounts = new Map();


        // Group reports by submission month
        reports.forEach(report => {

            if (!report.created_at) return;

            const monthKey = getMonthKey(
                report.created_at
            );

            if (!monthKey) return;

            monthlyCounts.set(
                monthKey,
                (monthlyCounts.get(monthKey) || 0) + 1
            );

        });


        // Include months with zero reports
        return months.map(month => ({

            ...month,

            count: monthlyCounts.get(month.key) || 0

        }));

    }, [reports]);


    // Reports Grouped by Category
    const reportCategories = useMemo(() => {

        const categoryCounts = new Map();

        reports.forEach(report => {

            const category =
                report.category?.trim() ||
                "Uncategorized";

            categoryCounts.set(
                category,
                (categoryCounts.get(category) || 0) + 1
            );

        });


        return Array.from(
            categoryCounts,
            ([category, count]) => ({
                category,
                count
            })
        ).sort((a, b) =>

            b.count - a.count ||
            a.category.localeCompare(b.category)

        );

    }, [reports]);


    // Highest category count for scaling bars
    const highestCategoryCount = Math.max(
        1,
        ...reportCategories.map(item => item.count)
    );


    // Count report priorities
    const priorityCounts = useMemo(() => {

        return {
            non_urgent: reports.filter(
                report => report.priority === "non_urgent"
            ).length,

            attention_needed: reports.filter(
                report => report.priority === "attention_needed"
            ).length,

            urgent: reports.filter(
                report => report.priority === "urgent"
            ).length
        };

    }, [reports]);


    // Generate a separate, text-only document from the loaded statistics.
    function printWrittenReport() {
        if (loading || error || !reportingPeriod) return;

        const printWindow = window.open("", "_blank");
        if (!printWindow) {
            window.alert("Please allow pop-ups to open the written statistics report.");
            return;
        }
        printWindow.opener = null;
        const doc = printWindow.document;
        doc.title = "Statistical Report | Tugon't Agapay";
        doc.documentElement.lang = "en";
        const style = doc.createElement("style");
        style.textContent = `
            @page { size: A4; margin: 18mm; }
            * { box-sizing: border-box; }
            body { font: 11pt/1.55 Arial, sans-serif; color: #222; margin: 0 auto; max-width: 174mm; padding: 18px; }
            header { text-align: center; border-bottom: 2px solid #347573; padding-bottom: 12px; }
            header p { margin: 2px 0; }
            header strong { font-size: 14pt; }
            h1 { font-size: 17pt; text-align: center; margin: 18px 0 10px; }
            h2 { font-size: 12pt; color: #285e5c; border-bottom: 1px solid #ccc; padding-bottom: 4px; margin: 18px 0 7px; break-after: avoid; }
            p { margin: 6px 0; overflow-wrap: anywhere; orphans: 3; widows: 3; }
            .meta { font-size: 10pt; }
            .signature { margin-top: 32px; break-inside: avoid; }
            footer { border-top: 1px solid #ccc; margin-top: 20px; font-size: 9pt; color: #555; text-align: center; }
            button { background: #347573; color: white; border: 0; border-radius: 5px; padding: 9px 16px; font: inherit; cursor: pointer; }
            @media print { body { padding: 0; max-width: none; } button { display: none !important; } }
        `;
        doc.head.appendChild(style);
        doc.body.replaceChildren();
        function add(parent, tag, value, className) {
            const node = doc.createElement(tag);
            node.textContent = value;
            if (className) node.className = className;
            parent.appendChild(node);
            return node;
        }
        const fmt = new Intl.DateTimeFormat("en-PH", {
            dateStyle: "long", timeZone: "Asia/Manila"
        });
        const periodStart = fmt.format(new Date(reportingPeriod.start));
        const periodEnd = fmt.format(new Date(new Date(reportingPeriod.end).getTime() - 1));
        const header = doc.createElement("header");
        doc.body.appendChild(header);
        add(header, "p", "Republic of the Philippines");
        add(header, "p", "Province of Cavite • Municipality of Silang");
        add(header, "strong", "Barangay Sabutan");
        add(header, "p", "Tugon't Agapay — Community Complaint and Disaster Report System");
        add(doc.body, "h1", "Statistical Report");
        add(doc.body, "p", `Reporting period: ${periodStart} to ${periodEnd}`, "meta");
        add(doc.body, "p", `Generated on: ${fmt.format(new Date())}`, "meta");
        add(doc.body, "p", "Scope: Non-archived reports submitted during the reporting period, based on their status at the time the dashboard data was loaded.", "meta");

        add(doc.body, "h2", "I. Executive Summary");
        add(doc.body, "p", `A total of ${totalReports} report(s) were recorded during the reporting period. Of these, ${communityComplaintsCount} (${communityPercentage}%) were community complaints and ${disasterReportsCount} (${disasterPercentage}%) were disaster reports. ${resolvedCount} report(s) were classified as resolved, representing a resolution rate of ${resolvedRate}% of all recorded reports.`);
        const otherTypes = totalReports - communityComplaintsCount - disasterReportsCount;
        if (otherTypes > 0) add(doc.body, "p", `${otherTypes} report(s) had other or unspecified report types.`);

        add(doc.body, "h2", "II. Report Status and Case Progress");
        add(doc.body, "p", reportStatuses.map(item => `${item.label}: ${item.count} (${calculatePercentage(item.count, totalReports)}%)`).join("; ") + ".");
        const activeCount = reportStatuses.filter(item => ["pending", "in_progress"].includes(item.status)).reduce((sum, item) => sum + item.count, 0);
        add(doc.body, "p", `${activeCount} report(s) remain pending or in progress. Reports awaiting approval or returned for revision are included in the In Progress count, in accordance with the system's status classification.`);
        const otherStatuses = totalReports - reportStatuses.reduce((sum, item) => sum + item.count, 0);
        if (otherStatuses > 0) add(doc.body, "p", `${otherStatuses} report(s) had other or unspecified statuses.`);

        add(doc.body, "h2", "III. Report Priority Distribution");
        add(doc.body, "p", `Across all report statuses, ${priorityCounts.non_urgent} report(s) were classified as non-urgent, ${priorityCounts.attention_needed} required attention, and ${priorityCounts.urgent} were classified as urgent.`);
        const otherPriorities = totalReports - priorityCounts.non_urgent - priorityCounts.attention_needed - priorityCounts.urgent;
        if (otherPriorities > 0) add(doc.body, "p", `${otherPriorities} report(s) had other or unspecified priorities.`);

        add(doc.body, "h2", "IV. Monthly Report Activity");
        // Derive months from the actual loaded period, including zero-count months.
        const startParts = getPhilippineDateParts(reportingPeriod.start);
        const writtenMonths = Array.from({ length: MONTHS_TO_DISPLAY }, (_, index) => {
            const date = new Date(Date.UTC(startParts.year, startParts.month - 1 + index, 1));
            const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
            return { label: date.toLocaleDateString("en-PH", { month: "long", year: "numeric", timeZone: "UTC" }), count: reports.filter(report => getMonthKey(report.created_at) === key).length };
        });
        add(doc.body, "p", writtenMonths.map(item => `${item.label}: ${item.count} report(s)`).join("; ") + ".");
        if (totalReports > 0) {
            const peak = Math.max(...writtenMonths.map(item => item.count));
            if (peak > 0) add(doc.body, "p", `The highest monthly submission count was ${peak}, recorded in ${writtenMonths.filter(item => item.count === peak).map(item => item.label).join(", ")}.`);
        }

        add(doc.body, "h2", "V. Report Category Analysis");
        if (reportCategories.length) {
            reportCategories.forEach(item => add(doc.body, "p", `${item.category}: ${item.count} report(s), or ${calculatePercentage(item.count, totalReports)}% of the total.`));
            const peak = reportCategories[0].count;
            add(doc.body, "p", `The most frequently reported ${reportCategories.filter(item => item.count === peak).length > 1 ? "categories were" : "category was"} ${reportCategories.filter(item => item.count === peak).map(item => item.category).join(", ")}, with ${peak} report(s) each.`);
        } else {
            add(doc.body, "p", "No report categories were recorded during the reporting period.");
        }

        add(doc.body, "h2", "VI. Conclusion and Recommendations");
        if (!totalReports) {
            add(doc.body, "p", "No reports were recorded for this period. A resolution rate cannot be meaningfully assessed without submitted reports.");
        } else {
            add(doc.body, "p", `The recorded resolution rate was ${resolvedRate}%. ${activeCount > 0 ? "Continued monitoring of pending and in-progress cases is recommended, with priority given to active urgent concerns." : "No reports in the loaded period are currently pending or in progress."} Periodic review of report categories and submission trends is recommended to support resource allocation and barangay planning.`);
        }
        add(doc.body, "p", "Prepared by: ______________________________", "signature");
        add(doc.body, "p", "Reviewed by: ______________________________");
        add(doc.body, "footer", "System-generated statistical summary | Tugon't Agapay");
        const printButton = add(doc.body, "button", "Print / Save as PDF");
        printButton.type = "button";
        printButton.addEventListener("click", () => printWindow.print());
        printWindow.focus();
    }

    // Loading State
    if (loading) {

        return (
            <main className="statistics-page">

                <div className="statistics-loading">

                    <FontAwesomeIcon
                        icon={faSpinner}
                        spin
                    />

                    <p>Loading report statistics...</p>

                </div>

            </main>
        );
    }


    // Error State
    if (error) {

        return (
            <main className="statistics-page">

                <div
                    className="statistics-error"
                    role="alert"
                >

                    <FontAwesomeIcon
                        icon={faTriangleExclamation}
                    />

                    <p>{error}</p>

                    <button
                        type="button"
                        onClick={fetchReports}
                    >
                        Try Again
                    </button>

                </div>

            </main>
        );
    }


    return (
        <main className="statistics-page">

            {/* Summary Cards */}
            <div className="statistics-print-toolbar"><h1>Statistics</h1><button type="button" className="admin-print-button" onClick={printWrittenReport}>Print / Save as PDF</button></div>
            {/* =====================================================
                ANIMATED SUMMARY CARDS
                ===================================================== */}

                <section className="statistics-summary">

                    {summaryCards.map(card => {

                        const isPercentage =
                            typeof card.value === "string" &&
                            card.value.endsWith("%");

                        const numericValue = isPercentage
                            ? parseFloat(card.value)
                            : Number(card.value);

                        return (

                            <div
                                className={`statistics-summary-card ${card.className}`}
                                key={card.title}
                            >

                                <div className="statistics-summary-icon">

                                    <FontAwesomeIcon
                                        icon={card.icon}
                                        aria-hidden="true"
                                    />

                                </div>

                                <div className="statistics-summary-information">

                                    <p>{card.title}</p>

                                    <h2>

                                        <AnimatedCount
                                            value={numericValue}
                                            duration={650}
                                            suffix={isPercentage ? "%" : ""}
                                            enabled={!loading}
                                        />

                                    </h2>

                                    <span>
                                        {card.description}
                                    </span>

                                </div>

                            </div>

                        );

                    })}

                </section>

            {/* Report Overview */}
            <section className="statistics-overview">

                <h2>Overview</h2>

                <div className="statistics-overview-content">

                    {/* Status Counts */}
                    {/* =====================================================
                        ANIMATED REPORT STATUS COUNTS
                        ===================================================== */}

                    <div className="statistics-status-list">

                        {reportStatuses.map(status => (

                            <div
                                className={`statistics-status-item ${status.className}`}
                                key={status.status}
                            >

                                <FontAwesomeIcon
                                    icon={status.icon}
                                    aria-hidden="true"
                                />

                                <span>
                                    {status.label}
                                </span>

                                <strong>

                                    <AnimatedCount
                                        value={status.count}
                                        duration={650}
                                        enabled={!loading}
                                    />

                                </strong>

                            </div>

                        ))}

                    </div>


                    {/* Dynamic Donut Chart */}
                    <ReportDonutChart
                        statuses={reportStatuses}
                        total={totalReports}
                    />

                </div>

            </section>


            {/* Complaint / Report Locations */}
            <section className="statistics-location-section">

                <div className="statistics-location-legend">

                    <h2>Complaint / Report Locations</h2>


                    {/* Non-Urgent */}
                    <div className="location-legend-item non-urgent">

                        <span></span>

                        <p>Non-Urgent</p>

                        <strong>
                            {priorityCounts.non_urgent}
                        </strong>

                    </div>


                    {/* Attention Needed */}
                    <div className="location-legend-item attention-needed">

                        <span></span>

                        <p>Attention Needed</p>

                        <strong>
                            {priorityCounts.attention_needed}
                        </strong>

                    </div>


                    {/* Urgent */}
                    <div className="location-legend-item urgent">

                        <span></span>

                        <p>Urgent</p>

                        <strong>
                            {priorityCounts.urgent}
                        </strong>

                    </div>

                </div>


                {/* Actual Report Location Map */}
                <div className="statistics-map-container">

                    <StatisticsMapWrapper
                        reports={reports}
                        expanded={false}
                    />

                    <button
                        type="button"
                        className="statistics-map-expand-overlay"
                        onClick={() => setShowStatisticsMap(true)}
                        aria-label="Expand report location map"
                    >

                        <span className="statistics-map-expand-label">

                            <FontAwesomeIcon icon={faExpand} />

                            View Full Map

                        </span>

                    </button>

                </div>

            </section>


            {/* Monthly Submitted Reports */}
            <section className="statistics-monthly-section">

                <h2>Submitted Report</h2>

                <MonthlyReportChart
                    monthlyReports={monthlyReports}
                />

            </section>


            {/* Reports by Category */}
            <section className="statistics-category-section">

                <h2>Reports by Category</h2>

                <div className="statistics-category-list">

                    {reportCategories.length > 0 ? (

                        reportCategories.map(item => (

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
                                            width: `${
                                                (
                                                    item.count /
                                                    highestCategoryCount
                                                ) * 100
                                            }%`
                                        }}
                                    />

                                </div>

                                <strong>{item.count}</strong>

                            </div>

                        ))

                    ) : (

                        <p className="statistics-empty">
                            No report categories available.
                        </p>

                    )}

                </div>

            </section>

            <StatisticsMapModal
                isOpen={showStatisticsMap}
                onClose={() => setShowStatisticsMap(false)}
                reports={reports}
            />
            
        </main>
    );
}