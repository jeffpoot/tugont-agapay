

import Link from "next/link";



import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faCircleQuestion,
    faUserShield,
    faArrowLeft
} from "@fortawesome/free-solid-svg-icons";

export default function Help() {
    return (
        <main>

            {/* Page Header */}
            <div className="admin-header-help-container">
                <h1>Help</h1>
            </div>

            <Link href="/admin/Admin_Help" className="admin-help-back-button">
             <FontAwesomeIcon icon={faArrowLeft} />
             <span>Back to Help</span>
            </Link>

            {/* Frequently Asked Questions Header */}
            <div className="admin-faq-header">
                <FontAwesomeIcon icon={faCircleQuestion} />
                <h2>Frequently Asked Questions</h2>
            </div>

            {/* Administrator Help Container */}
            <div className="admin-faq-container">

                {/* Container Title */}
                <div className="admin-faq-title">
                    <FontAwesomeIcon icon={faUserShield} />
                    <h3>Administrator Help</h3>
                </div>

                <br />

                {/* FAQ 1 */}
                <div className="admin-faq-item">
                    <p>Q1. How do I review a submitted report?</p>
                    <p>
                        Open the reports management section and select a
                        submitted report. Review its details, description,
                        location, and attached photos before deciding on
                        the appropriate action.
                    </p>
                </div>

                <br />

                {/* FAQ 2 */}
                <div className="admin-faq-item">
                    <p>Q2. What should I check before confirming a report?</p>
                    <p>
                        Check whether the report contains complete and
                        understandable information, a valid location,
                        relevant details, and supporting photos when necessary.
                    </p>
                </div>

                <br />

                {/* FAQ 3 */}
                <div className="admin-faq-item">
                    <p>Q3. When should I mark a report as In Progress?</p>
                    <p>
                        Use this status when the report has been reviewed
                        and accepted for action, and the barangay has started
                        addressing the reported concern.
                    </p>
                </div>

                <br />

                {/* FAQ 4 */}
                <div className="admin-faq-item">
                    <p>Q4. When should I mark a report as Resolved?</p>
                    <p>
                        Mark a report as Resolved only when the reported
                        concern has been addressed or the necessary action
                        has been completed.
                    </p>
                </div>

                <br />

                {/* FAQ 5 */}
                <div className="admin-faq-item">
                    <p>Q5. When should I mark a report as Rejected?</p>
                    <p>
                        Reject a report if it is invalid, duplicated,
                        outside the barangay's jurisdiction, or cannot
                        be processed for a valid reason. A rejected
                        report is permanently closed, so review the
                        details carefully before confirming.
                    </p>
                </div>

                <br />

                {/* FAQ 6 */}
                <div className="admin-faq-item">
                    <p>Q6. How do I edit or update a report status?</p>
                    <p>
                        Open the report details and select the appropriate
                        action or status. Review your changes before
                        confirming the update.
                    </p>
                </div>

                <br />

                {/* FAQ 7 */}
                <div className="admin-faq-item">
                    <p>Q7. How do I add, edit, or remove admin accounts?</p>
                    <p>
                        Only Super Administrators can manage administrator
                        accounts. They can add new accounts, update
                        administrator information, and deactivate existing
                        accounts through the admin management section.
                    </p>
                </div>

                <br />

                {/* FAQ 8 */}
                <div className="admin-faq-item">
                    <p>Q8. What if a report has incomplete information?</p>
                    <p>
                        Review the missing details and determine whether
                        the report can still be processed. Contact the
                        reporter through an available communication
                        channel if clarification is needed. Requests for
                        additional information through the system are
                        not currently available.
                    </p>
                </div>

                <br />

            </div>
        </main>
    );
}
