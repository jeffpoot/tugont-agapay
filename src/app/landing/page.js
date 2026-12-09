import Image from "next/image";
import Link from "next/link";
import "./landing.css";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";

import {
    REMEMBER_SESSION
} from "@/lib/supabase/session-policy";

import {
    reportingSteps,
    reportStatuses,
    residentFAQs
} from "@/lib/resident/helpContent";

import {
    getReportCategories,
    getReportPriority,
    getPriorityLabel,
    getPriorityColors
} from "@/lib/reports/priorityManager";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faClock,
    faSpinner,
    faCircleCheck,
    faFileCircleXmark,
    faLocationDot,
    faCalendarDays,
    faComment,
    faTriangleExclamation
} from "@fortawesome/free-solid-svg-icons";


/* =========================================================
   SYSTEM REPORT CATEGORIES
   ========================================================= */

const COMMUNITY_CATEGORIES =
    getReportCategories("community_complaint");

const DISASTER_CATEGORIES =
    getReportCategories("disaster_report");


/* =========================================================
   REPORT STATUS PRESENTATION
   ========================================================= */

const STATUS_PRESENTATION = {
    pending: {
        icon: faClock,
        text: "#94600D",
        background: "#FFF1DB",
        border: "#E7C78E"
    },
    "in-progress": {
        icon: faSpinner,
        text: "#315A9F",
        background: "#E8F0FF",
        border: "#B5CBF0"
    },
    resolved: {
        icon: faCircleCheck,
        text: "#287B50",
        background: "#E5F6EC",
        border: "#A9CEB8"
    },
    rejected: {
        icon: faFileCircleXmark,
        text: "#B42318",
        background: "#FDEAEA",
        border: "#E6B5B5"
    }
};


/* =========================================================
   ILLUSTRATIVE REPORT PREVIEWS

   These represent the actual system's report structure.

   No private resident records are retrieved or exposed.
   ========================================================= */

const REPORT_EXAMPLES = [
    {
        report_number: "0001",
        report_type: "disaster_report",
        title: "Road Flooding",
        category: "Flooding",
        status: "in_progress",
        location: "Example location, Barangay Sabutan",
        description:
            "Floodwater affecting road accessibility and public safety.",
        created_at: "2026-11-20T08:00:00+08:00"
    },
    {
        report_number: "0002",
        report_type: "community_complaint",
        title: "Illegal Dumping",
        category: "Environment & Sanitation",
        status: "pending",
        location: "Example location, Barangay Sabutan",
        description:
            "Improper waste disposal affecting neighborhood cleanliness.",
        created_at: "2026-11-21T09:00:00+08:00"
    },
    {
        report_number: "0003",
        report_type: "community_complaint",
        title: "Streetlight Outage",
        category: "Utilities & Public Service",
        status: "resolved",
        location: "Example location, Barangay Sabutan",
        description:
            "A damaged or non-functioning streetlight requiring maintenance.",
        created_at: "2026-11-22T10:00:00+08:00"
    }
];


/* =========================================================
   REPORTING STEP DESCRIPTIONS
   ========================================================= */

const STEP_DESCRIPTIONS = {
    "Complete your Proof of Residency verification":
        "Submit your Proof of Residency through User Settings and wait for verification.",

    "Choose a report type":
        "Choose between Community Complaint and Disaster Report.",

    "Enter the required information":
        "Complete the required details about the incident.",

    "Provide the incident location":
        "Enter the incident address or select its location on the map.",

    "Attach supporting photos when available":
        "Provide relevant supporting photos when available. Photos are optional.",

    "Review your report and provide consent":
        "Check your information and agree to the consent declaration.",

    "Submit your report":
        "Send your completed report to the barangay for review.",

    "Track your report through Report History":
        "Monitor your report status and check notifications for updates."
};


/* =========================================================
   DATE FORMATTING
   ========================================================= */

function formatDate(value) {
    if (!value) return "Date unavailable";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleDateString("en-PH", {
        month: "2-digit",
        day: "2-digit",
        year: "numeric",
        timeZone: "Asia/Manila"
    });
}


/* =========================================================
   REPORT STATUS CHIP
   ========================================================= */

function StatusChip({ status }) {

    const normalizedStatus = String(status || "")
        .trim()
        .toLowerCase()
        .replace(/[\s_]+/g, "-");

    const statusInfo = reportStatuses.find(
        item => item.className === normalizedStatus
    );

    const appearance =
        STATUS_PRESENTATION[normalizedStatus];

    return (
        <span
            className="landing-preview-chip"
            style={{
                "--preview-text":
                    appearance?.text || "#52647C",

                "--preview-bg":
                    appearance?.background || "#EDF1F8",

                "--preview-border":
                    appearance?.border || "#B5C5DF"
            }}
        >

            {appearance?.icon && (
                <FontAwesomeIcon
                    icon={appearance.icon}
                    aria-hidden="true"
                />
            )}

            {statusInfo?.name || "Unknown"}

        </span>
    );
}


/* =========================================================
   AUTOMATIC PRIORITY CHIP
   ========================================================= */

function PriorityChip({ category }) {

    const priority = getReportPriority(category);

    const colors = getPriorityColors(priority);

    return (
        <span
            className="landing-preview-chip"
            style={{
                "--preview-text":
                    colors?.text || "#52647C",

                "--preview-bg":
                    colors?.background || "#EDF1F8",

                "--preview-border":
                    colors?.border || "#B5C5DF"
            }}
        >

            {getPriorityLabel(priority)}

        </span>
    );
}


/* =========================================================
   PUBLIC REPORT PREVIEW
   ========================================================= */

function ReportPreview({ report }) {

    const typeLabel =
        report.report_type === "disaster_report"
            ? "Disaster Report"
            : "Community Complaint";

    return (

        <article className="landing-example-card">

            {/* Status and Priority */}

            <div className="landing-preview-meta">

                <StatusChip status={report.status} />

                <PriorityChip
                    category={report.category}
                />

                <span className="landing-preview-sample">
                    Sample report
                </span>

            </div>


            {/* Report Title */}

            <h3 className="landing-reports-title">

                {report.title}

            </h3>


            {/* Report Type and Category */}

            <p className="landing-reports-category">

                {typeLabel} · {report.category}

            </p>


            {/* Incident Location */}

            <p className="landing-preview-line">

                <FontAwesomeIcon
                    icon={faLocationDot}
                    aria-hidden="true"
                />

                <span>
                    {report.location}
                </span>

            </p>


            {/* Report Description */}

            <p className="landing-preview-line">

                <FontAwesomeIcon
                    icon={faComment}
                    aria-hidden="true"
                />

                <span>
                    {report.description}
                </span>

            </p>


            {/* Submission Date */}

            <p className="landing-preview-line">

                <FontAwesomeIcon
                    icon={faCalendarDays}
                    aria-hidden="true"
                />

                <span>
                    {formatDate(report.created_at)}
                </span>

            </p>


            {/* Report Reference */}

            <p className="landing-preview-reference">

                Report no: {report.report_number}

            </p>

        </article>

    );
}


/* =========================================================
   MAIN LANDING PAGE
   ========================================================= */

export default async function Landing() {

    /* =====================================================
       RESIDENT REMEMBER ME AUTHENTICATION
       ===================================================== */

    const supabase = await createClient();

    const cookieStore = await cookies();

    const rememberedSession = cookieStore.get(
        REMEMBER_SESSION
    )?.value;


    if (rememberedSession) {

        const { data, error } =
            await supabase.auth.getClaims();

        const claims = data?.claims;

        if (
            !error &&
            claims?.sub &&
            claims.session_id === rememberedSession
        ) {

            const [roleResult, profileResult] =
                await Promise.all([

                    supabase
                        .from("user_roles")
                        .select("role")
                        .eq("user_id", claims.sub)
                        .maybeSingle(),

                    supabase
                        .from("profiles")
                        .select("role")
                        .eq("id", claims.sub)
                        .maybeSingle()

                ]);


            const isResident =
                !roleResult.error &&
                !profileResult.error &&
                roleResult.data?.role === "resident" &&
                profileResult.data?.role === "resident";


            if (isResident) {

                const {
                    data: aal,
                    error: aalError
                } = await supabase.auth.mfa
                    .getAuthenticatorAssuranceLevel();

                if (
                    !aalError &&
                    aal?.currentLevel &&
                    aal?.nextLevel
                ) {

                    if (
                        aal.nextLevel === "aal2" &&
                        aal.currentLevel !== "aal2"
                    ) {

                        redirect("/auth/verify-mfa");

                    }

                    redirect("/resident");

                }

            }

        }

    }


    /* Emergency guidance from Resident Help */

    const emergencyGuidance = residentFAQs.find(
        item => item.id === "faq-11"
    )?.answer;


    /* =====================================================
       LANDING PAGE INTERFACE
       ===================================================== */

    return (

        <main className="landing-page">


            {/* =============================================
                PUBLIC HEADER
                ============================================= */}

            <header className="landing-navbar">

                <div className="landing-navbar-logo">

                    <Image
                        src="/TugontLogo.svg"
                        alt="Tugon't Agapay Logo"
                        width={100}
                        height={100}
                        className="logo"
                        priority
                    />

                    <div className="landing-navbar-brand">

                        <p className="landing-navbar-title">

                            Tugon&apos;t Agapay

                        </p>

                        <p className="landing-navbar-subtitle">

                            Community Complaint and
                            Disaster Report System

                        </p>

                    </div>

                </div>

            </header>


            <div className="landing-content">


                {/* =========================================
                    FULL-SCREEN HERO

                    Existing design and animation retained.
                    ========================================= */}

                <section
                    className="landing-welcome-container"
                    aria-labelledby="landing-welcome-title"
                >

                    <span className="landing-eyebrow">

                        Barangay-verified reporting

                    </span>

                    <h1 id="landing-welcome-title">
                        <span className="landing-title-line">
                            Your community&apos;s
                        </span>{" "}
                        <span className="landing-title-line">
                            voice, answered faster.
                        </span>
                    </h1>

                    <p>

                        Report community complaints and
                        disaster incidents in one place.
                        Tell us what happened, provide
                        the location, and track updates
                        as your barangay responds.

                    </p>

                    <div className="landing-actions">

                        <Link
                            href="/register"
                            className="landing-create-account-bttn"
                        >

                            Create Account

                        </Link>

                        <Link
                            href="/login"
                            className="landing-login-bttn"
                        >

                            Log In

                        </Link>

                    </div>

                </section>


                {/* =========================================
                    REPORT PREVIEWS
                    ========================================= */}

                <section
                    className="landing-reports-example-container"
                    aria-labelledby="landing-examples-title"
                >

                    <h2 id="landing-examples-title">

                        Report Preview

                    </h2>

                    <p className="landing-section-description">

                        Explore illustrative examples of
                        how reports and their progress
                        appear in the system.

                    </p>

                    <div className="landing-report-grid">

                        {REPORT_EXAMPLES.map(report => (

                            <ReportPreview
                                key={report.report_number}
                                report={report}
                            />

                        ))}

                    </div>

                </section>


                {/* =========================================
                    HOW IT WORKS

                    Uses the actual Resident Help steps.
                    ========================================= */}

                <section
                    className="landing-guide-container"
                    aria-labelledby="landing-guide-title"
                >

                    <h2 id="landing-guide-title">

                        How It Works

                    </h2>

                    <p className="landing-section-description">

                        Follow these {reportingSteps.length} steps
                        to submit and track your reports.

                    </p>

                    <ol className="landing-guide-grid">

                        {reportingSteps.map((step, index) => (

                            <li
                                key={step}
                                className="landing-guide-step"
                            >

                                <span
                                    className="landing-step-number"
                                    aria-hidden="true"
                                >

                                    {String(index + 1)
                                        .padStart(2, "0")}

                                </span>

                                <h3>

                                    {step}

                                </h3>

                                {STEP_DESCRIPTIONS[step] && (

                                    <p>

                                        {STEP_DESCRIPTIONS[step]}

                                    </p>

                                )}

                            </li>

                        ))}

                    </ol>

                </section>


                {/* =========================================
                    REPORT CATEGORY GUIDE

                    Uses the same categories as the actual
                    Community Complaint and Disaster forms.
                    ========================================= */}

                <section
                    className="landing-category-guide-container"
                    aria-labelledby="landing-category-title"
                >

                    <h2 id="landing-category-title">

                        What You Can Report

                    </h2>

                    <p className="landing-section-description">

                        Choose the appropriate report type
                        based on the nature of your concern.

                    </p>

                    <div className="landing-category-grid">


                        {/* Community Complaints */}

                        <article className="landing-community-complaints">

                            <h3>

                                Community Complaints

                            </h3>

                            <p>

                                Everyday issues that affect
                                the community and neighborhood.

                            </p>

                            <ul>

                                {COMMUNITY_CATEGORIES.map(category => (

                                    <li key={category}>

                                        {category}

                                    </li>

                                ))}

                            </ul>

                        </article>


                        {/* Disaster Reports */}

                        <article className="landing-disaster-reports">

                            <h3>

                                Disaster Reports

                            </h3>

                            <p>

                                Disaster-related incidents
                                and public safety concerns.

                            </p>

                            <ul>

                                {DISASTER_CATEGORIES.map(category => (

                                    <li key={category}>

                                        {category}

                                    </li>

                                ))}

                            </ul>

                        </article>

                    </div>


                    {/* Emergency Guidance */}

                    {emergencyGuidance && (

                        <aside className="landing-emergency-note">

                            <strong>

                                <FontAwesomeIcon
                                    icon={faTriangleExclamation}
                                    aria-hidden="true"
                                />

                                {" "}Emergency Assistance

                            </strong>

                            <p>

                                {emergencyGuidance}

                            </p>

                        </aside>

                    )}

                </section>


                {/* =========================================
                    REPORT STATUS GUIDE

                    Uses actual Resident Help definitions.
                    ========================================= */}

                <section
                    className="landing-status-guide"
                    aria-labelledby="landing-status-title"
                >

                    <h2 id="landing-status-title">

                        Understanding Report Statuses

                    </h2>

                    <p className="landing-section-description">

                        Understand what each status means
                        as your report progresses through
                        the barangay&apos;s review process.

                    </p>

                    <div className="landing-status-grid">

                        {reportStatuses.map(status => (

                            <article
                                key={status.className}
                                className="landing-status-card"
                            >

                                <StatusChip
                                    status={status.className}
                                />

                                <p>

                                    {status.description}

                                </p>

                            </article>

                        ))}

                    </div>

                </section>


                {/* =========================================
                    FINAL CALL TO ACTION
                    ========================================= */}

                <section
                    className="landing-final-cta"
                    aria-labelledby="landing-cta-title"
                >

                    <h2 id="landing-cta-title">

                        A safer and more responsive community
                        starts with you.

                    </h2>

                    <p className="landing-section-description">

                        Create an account, complete your
                        Proof of Residency verification, and start
                        reporting your community concerns.

                    </p>

                    <div className="landing-actions">

                        <Link
                            href="/register"
                            className="landing-create-account-bttn"
                        >

                            Get Started

                        </Link>

                        <Link
                            href="/login"
                            className="landing-login-bttn"
                        >

                            Log In

                        </Link>

                    </div>

                </section>

            </div>


            {/* =============================================
                PUBLIC FOOTER
                ============================================= */}

            <footer className="landing-footer">

                <p>

                    Tugon&apos;t Agapay

                </p>

                <p>

                    Community Complaint and
                    Disaster Report System

                </p>

                <p>

                    Barangay Sabutan, Silang, Cavite

                </p>

            </footer>

        </main>

    );

}