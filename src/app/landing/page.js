import Image from "next/image";
import Link from "next/link";
import "./landing.css";


export default function Landing() {
return (
    <main>
        {/* nav bar */}
        <nav className="landing-navbar">
            <div className="landing-navbar-logo">
                <Image
                    src="/TugontLogo.svg"
                    alt="Tugon't Agapay Logo"
                    width={100}
                    height={100}                            
                    className="logo"
                />
                <h1 className="landing-navbar-title">Tugon't Agapay</h1>
                <p className="landing-navbar-subtitle">Community Complaint and Disaster Report System</p>
            </div>
        </nav>
        <div className="landing-welcome-container">            
            <div>
            <h3>Barangay-verified reporting</h3>
            </div>

            <h1>Your community's voice, answered faster</h1>
            <p className="landing-typing-description">
    <span className="typing-line typing-line-1">
        Report community complaints and disasters in one place.
    </span>

    <span className="typing-line typing-line-2">
        Tell us what happened, pin the location, and track every update
    </span>

    <span className="typing-line typing-line-3">
        until it is resolved.
    </span>
</p>
            
            <Link href="/register" className="landing-register-link">
            <button className="landing-create-account-bttn">
                Create Account
            </button>
            </Link>

            <Link href="/login" className="landing-login-link">
                <button className="landing-login-bttn">
                    Login
                </button>
            </Link>
        </div>

        <div className="landing-reports-example-container">
            <div>
                <h2>Recent Complaints/Reports</h2>
            </div>

            {/*1st report*/}
            <div>
                <p className="landing-reports-title">Flooding on M.H. Del Pilar St.</p>
                <p className="landing-reports-category">Disaster Report · Disasters & Public Safety: Flooding.</p>
                <p className="landing-reports-location">M.H. Del Pilar St., Barangay 123</p>
            </div>

            {/*2nd report*/}
            <div>
                <p className="landing-reports-title">Illegal Dumping in Barangay 123</p>
                <p className="landing-reports-category">Community Complaint · Environment & Sanitation: Illegal Dumping.</p>
                <p className="landing-reports-location">Barangay 123, City of Manila</p>
            </div>      

            {/*3rd report*/}
            <div>
                <p className="landing-reports-title">Streetlight Outage on M.H. Del Pilar St.</p>
                <p className="landing-reports-category">Community Complaint · Public Utilities: Streetlight Outage.</p>
                <p className="landing-reports-location">M.H. Del Pilar St., Barangay 123</p>
            </div>

            <div className="landing-guide-container">
                <h2>How It Works</h2>
                <p>Steps from problem to solution:</p>

                <div className="landing-1st-guide-steps">
                    <h3>Choose a report type</h3>
                    <p>Pick the category that best fits the problem you want to report.</p>
                </div>

                <div className="landing-2nd-guide-steps">
                    <h3>Enter the required information</h3>
                    <p> Describe what happened and fill in the required details.</p>
                </div>

                <div className="landing-3rd-guide-steps">
                    <h3>Add a photo/location if needed</h3>
                    <p>Attach photos and pin the location on the map to help the barangay find the problem.</p>
                </div>

                <div className="landing-4th-guide-steps">
                    <h3>Review your report</h3>
                    <p>Check that everything is correct before you send it.</p>
                </div>

                <div className="landing-5th-guide-steps">
                    <h3>Submit your report</h3>
                    <p>Send your report to the barangay for review.</p>
                </div>

                <div className="landing-6th-guide-steps">
                    <h3>Track its status</h3>
                    <p>Follow your report history and see its urgency tag and status change as the barangay responds.</p>
                </div>
            </div>

            <div className="landing-category-guide-container">
                <h2>What you can report</h2>
                <p>Two report types, each sorted by urgency.</p>

                <div className="landing-community-complaints">
                    <h3>Community Complaints</h3>
                    <p>Everyday issues that affect your neighborhood.</p>

                    <ul>
                        <li>Infrastructure & Roads</li>
                        <li>Environment & Sanitation</li>
                        <li>Animals & Community Complaints</li>
                        <li>Utilities & Public Service</li>
                        <li>Accidents</li>
                        <li>Others</li>
                    </ul>

                </div>

                <div className="landing-disaster-reports">
                    <h3>Disaster Report</h3>
                    <p>Disasters and public safety emergencies.</p>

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