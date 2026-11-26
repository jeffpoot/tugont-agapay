
import Link from "next/link";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faBookOpenReader,
    faRightLong,
    faFileLines,
    faCircleQuestion,
    faAngleRight,
    faHeadphones,
    faEnvelope,
    faPhone,
    faClock,
    faLocationDot,
    faTriangleExclamation
} from "@fortawesome/free-solid-svg-icons";

export default function Help() {
    return (
        <main>

            {/* Resident Help Container Header */}
            <div className="resident-header-help-container">
                <h1>Help</h1>
                <p>Find answers and support</p>
            </div>

            {/* 1st Help Container */}
            <div className="resident-first-help-container">
                <FontAwesomeIcon icon={faBookOpenReader} />
                <h2>How to Report an Issue</h2>
                <p>A simple step-by-step guide to reporting issues.</p>

                {/* 1st Instruction */}
                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Choose a report type</p>
                </div>

                {/* 2nd Instruction */}
                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Enter the required information</p>
                </div>

                {/* 3rd Instruction */}
                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Add a photo and location details</p>
                </div>

                {/* 4th Instruction */}
                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Review your report</p>
                </div>

                {/* 5th Instruction */}
                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Submit your report</p>
                </div>

                {/* 6th Instruction */}
                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Track your report</p>
                </div>
            </div>

            {/* 2nd Help Container */}
            <div className="resident-second-help-container">
                <FontAwesomeIcon icon={faFileLines} />
                <h2>Report Status Guide</h2>
                <p>What each status label means</p>

                <table>
                    <thead>
                        <tr>
                            <th>Status</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>

                    <tbody>
                        <tr>
                            <td>Pending</td>
                            <td>The report is awaiting review.</td>
                        </tr>

                        <tr>
                            <td>In Progress</td>
                            <td>Action is currently being taken.</td>
                        </tr>

                        <tr>
                            <td>Resolved</td>
                            <td>The reported issue has been resolved.</td>
                        </tr>

                        <tr>
                            <td>Rejected</td>
                            <td>The report was not accepted.</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* 3rd Help Container */}
            <div className="resident-third-help-container">
                <FontAwesomeIcon icon={faCircleQuestion} />
                <h2>Frequently Asked Questions</h2>
                <p>Find answers to common questions about our services.</p>

                {/* 1st FAQ */}
                <Link
                    href="/resident/Help/Help_Guide#faq-1"
                    className="resident-faq-link"
                >
                    <p>How to file a report?</p>
                    <FontAwesomeIcon icon={faAngleRight} />
                </Link>

                {/* 2nd FAQ */}
                <Link
                    href="/resident/Help/Help_Guide#faq-2"
                    className="resident-faq-link"
                >
                    <p>How to check report status?</p>
                    <FontAwesomeIcon icon={faAngleRight} />
                </Link>

                {/* 3rd FAQ */}
                <Link
                    href="/resident/Help/Help_Guide#faq-3"
                    className="resident-faq-link"
                >
                    <p>How to edit my report?</p>
                    <FontAwesomeIcon icon={faAngleRight} />
                </Link>

                {/* 4th FAQ */}
                <Link
                    href="/resident/Help/Help_Guide#faq-4"
                    className="resident-faq-link"
                >
                    <p>How to delete my report?</p>
                    <FontAwesomeIcon icon={faAngleRight} />
                </Link>

                {/* 5th FAQ */}
                <Link
                    href="/resident/Help/Help_Guide#faq-5"
                    className="resident-faq-link"
                >
                    <p>How to change my password?</p>
                    <FontAwesomeIcon icon={faAngleRight} />
                </Link>

                {/* 6th FAQ */}
                <Link
                    href="/resident/Help/Help_Guide#faq-6"
                    className="resident-faq-link"
                >
                    <p>How to update my profile information?</p>
                    <FontAwesomeIcon icon={faAngleRight} />
                </Link>

                {/* 7th FAQ */}
                <Link
                    href="/resident/Help/Help_Guide#faq-7"
                    className="resident-faq-link"
                >
                    <p>What are the report status meanings?</p>
                    <FontAwesomeIcon icon={faAngleRight} />
                </Link>

                {/* 8th FAQ */}
                <Link
                    href="/resident/Help/Help_Guide#faq-8"
                    className="resident-faq-link"
                >
                    <p>Who can access this system?</p>
                    <FontAwesomeIcon icon={faAngleRight} />
                </Link>
            </div>

            {/* 4th Help Container */}
            <div className="resident-fourth-help-container">

                <div>
                    <FontAwesomeIcon icon={faHeadphones} />
                    <h2>Contact Support</h2>
                    <p>For problems with the system</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faEnvelope} />
                    <h2>Email Support</h2>
                    <p>contact@support.com</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faPhone} />
                    <h2>Phone Support</h2>
                    <p>0000-000-0000</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faClock} />
                    <h2>Support Hours</h2>
                    <p>Monday - Friday: 9:00 AM - 5:00 PM</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faLocationDot} />
                    <h2>Visit Our Office</h2>
                    <p>123 Main Street, City, State 12345</p>
                </div>

                {/* Emergency Hotlines */}
                <div>
                    <FontAwesomeIcon icon={faTriangleExclamation} />
                    <h2>Philippine Emergency Hotlines</h2>
                </div>

                <div>
                    <p>National Emergency Hotline</p>
                    <p>911</p>
                </div>

                <div>
                    <p>Philippine Red Cross</p>
                    <p>143</p>
                </div>

                <div>
                    <p>National Disaster Risk Reduction and Management Council</p>
                    <p>(02)8911-1406</p>
                </div>

                <div>
                    <p>Bureau of Fire Protection</p>
                    <p>(02)8426-0219</p>
                </div>

                <div>
                    <p>Philippine National Police</p>
                    <p>117</p>
                </div>

            </div>
        </main>
    );
}
