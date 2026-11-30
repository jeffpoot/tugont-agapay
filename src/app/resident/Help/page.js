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

    const faqs = [
        "How to file a report?",
        "How to check report status?",
        "How to edit my report?",
        "How to delete my report?",
        "How to change my password?",
        "How to update my profile information?",
        "What are the report status meanings?",
        "Who can access this system?"
    ];

    return (

        <main>

            {/* Resident Help Container Header */}

            <div className="resident-header-help-container">

                <h1>Help</h1>

                <p>Find answers and support</p>

            </div>

            {/* =================================================
                1ST HELP CONTAINER
                ================================================= */}

            <div className="resident-first-help-container">

                <FontAwesomeIcon icon={faBookOpenReader} />

                <h2>How to Report an Issue</h2>

                <p>
                    A simple step-by-step guide to reporting issues.
                </p>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Choose a report type</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Enter the required information</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Add a photo and location details</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Review your report</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Submit your report</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Track your report</p>
                </div>

            </div>

            {/* =================================================
                2ND HELP CONTAINER
                ================================================= */}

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
                            <td>
                                The report is awaiting review.
                            </td>
                        </tr>

                        <tr>
                            <td>In Progress</td>
                            <td>
                                Action is currently being taken.
                            </td>
                        </tr>

                        <tr>
                            <td>Resolved</td>
                            <td>
                                The reported issue has been addressed, and its resolution has received final approval.
                            </td>
                        </tr>

                        <tr>
                            <td>Rejected</td>
                            <td>
                                The report has been deemed invalid or unsuitable for action, and its rejection has received final approval.
                            </td>
                        </tr>

                    </tbody>

                </table>

            </div>

            {/* =================================================
                3RD HELP CONTAINER - FAQ
                ================================================= */}

            <div className="resident-third-help-container">

                <FontAwesomeIcon icon={faCircleQuestion} />

                <h2>Frequently Asked Questions</h2>

                <p>
                    Find answers to common questions about our services.
                </p>

                {faqs.map((question, index) => (

                    <Link
                        key={index}
                        href={`/resident/Help/Help_Guide#faq-${index + 1}`}
                        className="resident-faq-link"
                        scroll={false}
                    >

                        <p>{question}</p>

                        <FontAwesomeIcon icon={faAngleRight} />

                    </Link>

                ))}

            </div>

            {/* =================================================
                4TH HELP CONTAINER - CONTACT SUPPORT
                ================================================= */}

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
                    <p>
                        National Disaster Risk Reduction
                        and Management Council
                    </p>
                    <p>(02) 8911-1406 / (02) 8912-2665</p>
                </div>

                <div>
                    <p>Bureau of Fire Protection</p>
                    <p>(02) 8426-0219 / (02) 8426-0246</p>
                </div>

                <div>
                    <p>Philippine National Police</p>
                    <p>911 (Emergency Response) / (02) 8722-0650</p>
                </div>

            </div>

        </main>

    );

}