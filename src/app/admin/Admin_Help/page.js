import "../../style/admin.css";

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
    faTriangleExclamation, faSpinner, faCircleCheck, faFileCircleXmark
} from "@fortawesome/free-solid-svg-icons";

export default function Help() {

    const faqs = [
        "How do I review a submitted report?",
        "What should I check before confirming a report?",
        "When should I mark a report as In Progress?",
        "When should I mark a report as Resolved?",
        "When should I mark a report as Rejected?",
        "How do I edit or update a report status?",
        "How do I add, edit, or remove admin accounts?",
        "What if a report has incomplete information?",
        "What happens if my submission is returned?",
        "How do I receive report and assignment updates?"
    ];

    return (

        <main>

            {/* =================================================
                ADMIN HELP HEADER
                ================================================= */}

            <div className="admin-header-help-container">

                <h1>Help</h1>

                <p>
                    Find answers and support for managing reports
                    and admin system.
                </p>

            </div>


            {/* =================================================
                1ST HELP CONTAINER - REPORT MANAGEMENT GUIDE
                ================================================= */}

            <div className="admin-first-help-container">

                <FontAwesomeIcon icon={faBookOpenReader} />

                <h2>How to Manage a Report</h2>

                <p>
                    A step-by-step guide for reviewing submitted
                    community complaints and disaster reports.
                </p>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Open the report list</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Check report details</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Review photos and supporting evidence</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Accept the case or review your assignment</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Submit a resolution or rejection request</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Wait for formal review and final approval</p>
                </div>

            </div>


            {/* =================================================
                2ND HELP CONTAINER - REPORT STATUS GUIDE
                ================================================= */}

            <div className="admin-second-help-container">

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
                            <td><span className="status-pill status-pending"><FontAwesomeIcon icon={faClock} />Pending</span></td>
                            <td>
                                The report is awaiting review and
                                official acceptance.
                            </td>
                        </tr>

                        <tr>
                            <td><span className="status-pill status-progress"><FontAwesomeIcon icon={faSpinner} />In Progress</span></td>
                            <td>
                                An official is handling the report.
                                This also includes submissions
                                awaiting final approval.
                            </td>
                        </tr>

                        <tr>
                            <td><span className="status-pill status-resolved"><FontAwesomeIcon icon={faCircleCheck} />Resolved</span></td>
                            <td>
                                The reported issue has been addressed
                                and its resolution has received final approval.
                            </td>
                        </tr>

                        <tr>
                            <td><span className="status-pill status-rejected"><FontAwesomeIcon icon={faFileCircleXmark} />Rejected</span></td>
                            <td>
                                The report has been deemed unsuitable for action, and its rejection has received final approval.
                            </td>
                        </tr>

                    </tbody>

                </table>

            </div>


            {/* =================================================
                3RD HELP CONTAINER - FAQ
                ================================================= */}

            <div className="admin-third-help-container">

                <FontAwesomeIcon icon={faCircleQuestion} />

                <h2>Frequently Asked Questions</h2>

                <p>
                    Find answers to common questions about report
                    management and administrative services.
                </p>

                {faqs.map((question, index) => (

                    <Link
                        key={index}
                        href={`/admin/Admin_Help/Admin_Help_Guide#faq-${index + 1}`}
                        className="admin-faq-link"
                        scroll={false}
                    >

                        <div>

                            <p>{question}</p>

                            <FontAwesomeIcon icon={faAngleRight} />

                        </div>

                    </Link>

                ))}

            </div>


            {/* =================================================
                4TH HELP CONTAINER - CONTACT SUPPORT
                ================================================= */}

            <div className="admin-fourth-help-container">

                <div>

                    <FontAwesomeIcon icon={faHeadphones} />

                    <h2>Contact Support</h2>

                    <p>
                        Get in touch with our support team for
                        further assistance.
                    </p>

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


                {/* Philippine Emergency Hotlines */}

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