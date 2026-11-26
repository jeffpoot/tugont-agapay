

import "../../style/admin.css";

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

import Link from "next/link";

export default function Help() {
    return (
        <main>
            {/* Admin Help Container Header */}
            <div className="admin-header-help-container">
                <h1>Help</h1>
                <p>Find answers and support for managing reports and admin system</p>
            </div>

            {/* 1st Help Container */}
            <div className="admin-first-help-container">
                <FontAwesomeIcon icon={faBookOpenReader} />
                <h2>How to Report an Issue</h2>
                <p>A step-by-step guide for reviewing submitted community complaints and disaster reports.</p>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Open the report list</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Check Report Details</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Review photo and evidence</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Add review marks</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Update report status</p>
                </div>

                <div>
                    <FontAwesomeIcon icon={faRightLong} />
                    <p>Confirm Changes</p>
                </div>
            </div>

            {/* 2nd Help Container */}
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
            <div className="admin-third-help-container">
                <FontAwesomeIcon icon={faCircleQuestion} />
                <h2>Frequently Asked Questions</h2>
                <p>Find answers to common questions about our services.</p>

                {/* FAQ 1 */}
                <Link href="/admin/Admin_Help/Admin_Help_Guide" className="admin-faq-link">
                    <div>
                        <p>How do I review a submitted report?</p>
                        <FontAwesomeIcon icon={faAngleRight} />
                    </div>
                </Link>

                {/* FAQ 2 */}
                <Link href="/admin/Admin_Help/Admin_Help_Guide" className="admin-faq-link">
                    <div>
                        <p>What should I check before confirming a report?</p>
                        <FontAwesomeIcon icon={faAngleRight} />
                    </div>
                </Link>

                {/* FAQ 3 */}
                <Link href="/admin/Admin_Help/Admin_Help_Guide" className="admin-faq-link">
                    <div>
                        <p>When should I mark a report as In Progress?</p>
                        <FontAwesomeIcon icon={faAngleRight} />
                    </div>
                </Link>

                {/* FAQ 4 */}
                <Link href="/admin/Admin_Help/Admin_Help_Guide" className="admin-faq-link">
                    <div>
                        <p>When should I mark a report as resolved?</p>
                        <FontAwesomeIcon icon={faAngleRight} />
                    </div>
                </Link>

                {/* FAQ 5 */}
                <Link href="/admin/Admin_Help/Admin_Help_Guide" className="admin-faq-link">
                    <div>
                        <p>When should I mark a report as Rejected?</p>
                        <FontAwesomeIcon icon={faAngleRight} />
                    </div>
                </Link>

                {/* FAQ 6 */}
                <Link href="/admin/Admin_Help/Admin_Help_Guide" className="admin-faq-link">
                    <div>
                        <p>How do I edit or update a report status?</p>
                        <FontAwesomeIcon icon={faAngleRight} />
                    </div>
                </Link>

                {/* FAQ 7 */}
                <Link href="/admin/Admin_Help/Admin_Help_Guide" className="admin-faq-link">
                    <div>
                        <p>How do I add, edit, or remove admin accounts?</p>
                        <FontAwesomeIcon icon={faAngleRight} />
                    </div>
                </Link>

                {/* FAQ 8 */}
                <Link href="/admin/Admin_Help/Admin_Help_Guide" className="admin-faq-link">
                
                    <div>
                        <p>What if a report has incomplete information?</p>
                        <FontAwesomeIcon icon={faAngleRight} />
                    </div>
                </Link>
            </div>

            

            {/* 4th Help Container */}
            <div className="admin-fourth-help-container">

                <div>
                    <FontAwesomeIcon icon={faHeadphones} />
                    <h2>Contact Support</h2>
                    <p>Get in touch with our support team for further assistance</p>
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
