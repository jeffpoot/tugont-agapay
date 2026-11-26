
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import "@/app/style/resident.css";

const faqItems = [
    {
        id: "faq-1",
        question: "How do I file a report?",
        answer:
            "Choose File a Community Complaint or File a Disaster Report. Complete the required details, provide the location and description, attach photos if available, and submit your report."
    },
    {
        id: "faq-2",
        question: "How do I check report status?",
        answer:
            "Go to Recent Complaints or Report History to view your submitted reports. You can check the current status of each report and see updates provided by the barangay officials."
    },
    {
        id: "faq-3",
        question: "How do I edit my report?",
        answer:
            "You can edit your report while its status is Pending. Open the report, make the necessary changes, and save them. Once the report has been processed, editing is no longer available to residents."
    },
    {
        id: "faq-4",
        question: "How do I cancel my report?",
        answer:
            "You may cancel your report while its status is Pending. Once the report has been processed, cancellation may no longer be available. Please contact the barangay administrator for further assistance."
    },
    {
        id: "faq-5",
        question: "How do I change my password?",
        answer:
            "Go to User Settings and find the password option. Follow the instructions to update your password and save your changes."
    },
    {
        id: "faq-6",
        question: "How do I update my profile?",
        answer:
            "Open User Settings and edit the information you want to update. Review your details, then click Save Changes."
    },
    {
        id: "faq-7",
        question: "What do the report statuses mean?",
        answer:
            "Pending means your report is waiting for review. In Progress means the report is being addressed. Resolved means the reported issue has been addressed. Rejected means the report was not accepted and has been closed."
    },
    {
        id: "faq-8",
        question: "Who can access this system?",
        answer:
            "Registered residents can submit reports and monitor their status. Barangay officials and administrators can review, manage, and update reports according to their assigned roles."
    }
];

export default function HelpGuide() {
    const [selectedFaq, setSelectedFaq] = useState("faq-1");

    useEffect(() => {
        const updateSelectedFaq = () => {
            const hash = window.location.hash.replace("#", "");

            if (faqItems.some((item) => item.id === hash)) {
                setSelectedFaq(hash);

                requestAnimationFrame(() => {
                    document.getElementById(hash)?.scrollIntoView({
                        behavior: "smooth",
                        block: "center"
                    });
                });
            }
        };

        updateSelectedFaq();

        window.addEventListener("hashchange", updateSelectedFaq);

        return () => {
            window.removeEventListener("hashchange", updateSelectedFaq);
        };
    }, []);

    const handleFaqClick = (faqId) => {
        setSelectedFaq(faqId);
        window.history.replaceState(null, "", `#${faqId}`);
    };

    return (
        <main>
            <div className="admin-header-help-guide-container">

                <Link
                    href="/resident/Help"
                    className="admin-help-back-button"
                >
                    <span>←</span> Back
                </Link>

                <h1>Resident Help</h1>
                <h3>Frequently Asked Questions and Answers</h3>

                <section className="administrator-help-container">
                    <h3>Frequently Asked Questions</h3>

                    <div className="resident-faq-guide-list">
                        {faqItems.map((faq, index) => {
                            const isSelected = selectedFaq === faq.id;

                            return (
                                <article
                                    key={faq.id}
                                    id={faq.id}
                                    className={`resident-faq-guide-item ${
                                        isSelected ? "selected" : ""
                                    }`}
                                >
                                    {isSelected && (
                                        <span className="resident-faq-selected-label">
                                            Selected FAQ
                                        </span>
                                    )}

                                    <button
                                        type="button"
                                        className="resident-faq-question"
                                        onClick={() => handleFaqClick(faq.id)}
                                        aria-expanded={isSelected}
                                    >
                                        Q{index + 1}. {faq.question}
                                    </button>

                                    <p className="resident-faq-answer">
                                        {faq.answer}
                                    </p>
                                </article>
                            );
                        })}
                    </div>
                </section>
            </div>
        </main>
    );
}
