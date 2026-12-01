import Image from "next/image";
import Link from "next/link";
import "./landing.css";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";

import {
    REMEMBER_SESSION
} from "@/lib/supabase/session-policy";

/* =====================================================
   DYNAMIC PAGE RENDERING
   ===================================================== */

// export const dynamic = "force-dynamic";

/* =====================================================
   LANDING PAGE
   ===================================================== */

export default async function Landing() {

    /* =================================================
       RESIDENT REMEMBER ME AUTHENTICATION
       ================================================= */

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

            /* Retrieve account roles */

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

            /* Remember Me is exclusive to residents */

            const isResident =
                !roleResult.error &&
                !profileResult.error &&
                roleResult.data?.role === "resident" &&
                profileResult.data?.role === "resident";

            if (isResident) {

                /* Preserve MFA security requirements */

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

                    /* Automatically return to dashboard */

                    redirect("/resident");

                }

            }

        }

    }

    /* =================================================
       LANDING PAGE INTERFACE
       ================================================= */

    return (

        <main>

            {/* =========================================
                NAVIGATION BAR
                ========================================= */}

            <nav className="landing-navbar">

                <div className="landing-navbar-logo">

                    <Image
                        src="/TugontLogo.svg"
                        alt="Tugon't Agapay Logo"
                        width={100}
                        height={100}
                        className="logo"
                        priority
                    />

                    <h1 className="landing-navbar-title">

                        Tugon't Agapay

                    </h1>

                    <p className="landing-navbar-subtitle">

                        Community Complaint and Disaster Report System

                    </p>

                </div>

            </nav>

            {/* =========================================
                WELCOME CONTAINER
                ========================================= */}

            <div className="landing-welcome-container">

                <div>

                    <h3>Barangay-verified reporting</h3>

                </div>

                <h1>

                    Your community's voice, answered faster

                </h1>

                <p className="landing-typing-description">

                    <span className="typing-line typing-line-1">

                        Report community complaints and disaster reports in one place.

                    </span>

                    <span className="typing-line typing-line-2">

                        Tell us what happened, pin the location, and track every update

                    </span>

                    <span className="typing-line typing-line-3">

                        until it is resolved.

                    </span>

                </p>

                {/* Create Account Button */}

                <Link
                    href="/register"
                    className="landing-register-link"
                >

                    <button className="landing-create-account-bttn">

                        Create Account

                    </button>

                </Link>

                {/* Login Button */}

                <Link
                    href="/login"
                    className="landing-login-link"
                >

                    <button className="landing-login-bttn">

                        Login

                    </button>

                </Link>

            </div>

            {/* =========================================
                RECENT REPORT EXAMPLES
                ========================================= */}

            <div className="landing-reports-example-container">

                <div>

                    <h2>Recent Complaints/Reports</h2>

                </div>

                {/* First Report */}

                <div>

                    <p className="landing-reports-title">

                        Flooding on M.H. Del Pilar St.

                    </p>

                    <p className="landing-reports-category">

                        Disaster Report · Disasters & Public Safety: Flooding.

                    </p>

                    <p className="landing-reports-location">

                        M.H. Del Pilar St., Barangay 123

                    </p>

                </div>

                {/* Second Report */}

                <div>

                    <p className="landing-reports-title">

                        Illegal Dumping in Barangay 123

                    </p>

                    <p className="landing-reports-category">

                        Community Complaint · Environment & Sanitation: Illegal Dumping.

                    </p>

                    <p className="landing-reports-location">

                        Barangay 123, City of Manila

                    </p>

                </div>

                {/* Third Report */}

                <div>

                    <p className="landing-reports-title">

                        Streetlight Outage on M.H. Del Pilar St.

                    </p>

                    <p className="landing-reports-category">

                        Community Complaint · Public Utilities: Streetlight Outage.

                    </p>

                    <p className="landing-reports-location">

                        M.H. Del Pilar St., Barangay 123

                    </p>

                </div>

                {/* =====================================
                    HOW IT WORKS
                    ===================================== */}

                <div className="landing-guide-container">

                    <h2>How It Works</h2>

                    <p>Steps from problem to solution:</p>

                    {/* Step 1 */}

                    <div className="landing-1st-guide-steps">

                        <h3>Choose a report type</h3>

                        <p>

                            Pick the category that best fits the problem you want to report.

                        </p>

                    </div>

                    {/* Step 2 */}

                    <div className="landing-2nd-guide-steps">

                        <h3>Enter the required information</h3>

                        <p>

                            Describe what happened and fill in the required details.

                        </p>

                    </div>

                    {/* Step 3 */}

                    <div className="landing-3rd-guide-steps">

                        <h3>Add a photo/location if needed</h3>

                        <p>
                            Attach photos and pin the location on the map to help barangay officials locate the reported issue.
                        </p>

                    </div>

                    {/* Step 4 */}

                    <div className="landing-4th-guide-steps">

                        <h3>Review your report</h3>

                        <p>

                            Check that everything is correct before you send it.

                        </p>

                    </div>

                    {/* Step 5 */}

                    <div className="landing-5th-guide-steps">

                        <h3>Submit your report</h3>

                        <p>

                            Send your report to the barangay for review.

                        </p>

                    </div>

                    {/* Step 6 */}

                    <div className="landing-6th-guide-steps">

                        <h3>Track its status</h3>

                        <p>

                            Follow your report history and see its urgency tag and status change as the barangay responds.

                        </p>

                    </div>

                </div>

                {/* =====================================
                    REPORT CATEGORY GUIDE
                    ===================================== */}

                <div className="landing-category-guide-container">

                    <h2>What you can report</h2>

                    <p>

                        Two report types, each sorted by urgency.

                    </p>

                    {/* Community Complaints */}

                    <div className="landing-community-complaints">

                        <h3>Community Complaints</h3>

                        <p>

                            Everyday issues that affect your neighborhood.

                        </p>

                        <ul>

                            <li>Infrastructure & Roads</li>

                            <li>Environment & Sanitation</li>

                            <li>Animals & Community Complaints</li>

                            <li>Utilities & Public Service</li>

                            <li>Accidents</li>

                            <li>Others</li>

                        </ul>

                    </div>

                    {/* Disaster Reports */}

                    <div className="landing-disaster-reports">

                        <h3>Disaster Report</h3>

                        <p>

                            Disasters and public safety emergencies.

                        </p>

                        <ul>

                            <li>Flooding</li>

                            <li>Fire Hazards</li>

                            <li>Fallen trees</li>

                            <li>Earthquake</li>

                            <li>Landslide</li>

                            <li>Storm Damage</li>

                        </ul>

                    </div>

                </div>

            </div>

        </main>

    );

}