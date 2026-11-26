
import Link from "next/link";
import "@/app/style/resident.css";

export default function Help() {
    return (
        <main>
            <div className="admin-header-help-guide-container">

                {/* BACK BUTTON */}
                <Link href="/resident/Help" className="admin-help-back-button">
                    <span>←</span> Back
                </Link>

                {/* Admin Help Container Header */}
                <h1>Help</h1>
                <h3>Frequently Asked Questions</h3>

                <div className="administrator-help-container">
                    <h3>Administrator Help</h3>

                    <div>
                        <p>Q1. How do I review a submitted report?</p>
                        <p>Open the reports management section and select a submitted report. Review its details, description, location, and attached photos before deciding on the appropriate action.</p>
                    </div>

                    <div>
                        <p>Q2. What should I check before confirming a report?</p>
                        <p>Check whether the report contains complete and understandable information, a valid location, relevant details, and supporting photos when necessary.</p>
                    </div>

                    <div>
                        <p>Q3. When should I mark a report as In Progress?</p>
                        <p>Use this status when the report has been reviewed and accepted for action, and the barangay has started addressing the reported concern.</p>
                    </div>

                    <div>
                        <p>Q4. When should I mark a report as Resolved?</p>
                        <p>Mark a report as Resolved only when the reported concern has been addressed or the necessary action has been completed.</p>
                    </div>

                    <div>
                        <p>Q5. When should I mark a report as Rejected?</p>
                        <p>Reject a report if it is invalid, duplicated, outside the barangay's jurisdiction, or cannot be processed for a valid reason. A rejected report is permanently closed, so review the details carefully before confirming.</p>
                    </div>

                    <div>
                        <p>Q6. How do I edit or update a report status?</p>
                        <p>Open the report details and select the appropriate action or status. Review your changes before confirming the update.</p>
                    </div>

                    <div>
                        <p>Q7. How do I add, edit, or remove admin accounts?</p>
                        <p>Only Super Administrators can manage administrator accounts. They can add new accounts, update administrator information, and deactivate existing accounts through the admin management section.</p>
                    </div>

                    <div>
                        <p>Q8. What if a report has incomplete information?</p>
                        <p>Review the missing details and determine whether the report can still be processed. Contact the reporter through an available communication channel if clarification is needed. Direct requests for additional information through the system are not currently available.</p>
                    </div>
                </div>
            </div>
        </main>
    );
}
