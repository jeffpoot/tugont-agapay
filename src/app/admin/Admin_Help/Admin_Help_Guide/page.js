"use client";

import "@/app/style/admin.css";

import { useEffect, useRef, useState } from "react";

import Link from "next/link";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faCircleQuestion,
    faUserShield,
    faArrowLeft,
    faChevronDown
} from "@fortawesome/free-solid-svg-icons";


/* =========================================================
   ADMIN FREQUENTLY ASKED QUESTIONS
   ========================================================= */

const faqs = [

    {
        id: "faq-1",

        question: "How do I review a submitted report?",

        answer:
            "Go to the Overview page and locate the submitted report you want to review. Click View Details to examine the report title, description, category, incident location, resident information, and attached photos. Review all available information before accepting the case or taking further action."
    },

    {
        id: "faq-2",

        question: "What should I check before confirming a report?",

        answer:
            "Verify that the report contains complete and understandable information, a valid incident location, relevant details, and supporting evidence when necessary. Make sure that the reported concern falls within the barangay's jurisdiction and is appropriate for further action."
    },

    {
        id: "faq-3",

        question: "When should I mark a report as In Progress?",

        answer:
            "A report becomes In Progress when a barangay official accepts the case or is assigned to handle it. This indicates that the report is already being processed. Reports awaiting Super Admin approval also remain In Progress until a final decision has been approved."
    },

    {
        id: "faq-4",

        question: "When should I mark a report as Resolved?",

        answer:
            "Submit a resolution when the reported concern has been addressed or the necessary action has been completed. Provide a clear explanation of the actions taken and attach supporting evidence as required. The report will remain In Progress until the Super Admin approves your resolution submission.",

        note:
            "Submitting a resolution does not immediately change the report status to Resolved. Super Admin approval is required."
    },

    {
        id: "faq-5",

        question: "When should I mark a report as Rejected?",

        answer:
            "Submit a rejection request when a report is invalid, duplicated, outside the barangay's jurisdiction, or cannot be processed for a valid reason. Provide a clear rejection explanation and relevant supporting evidence. The report will only become Rejected once the Super Admin approves your request.",

        note:
            "Review the report carefully before submitting a rejection request. The Super Admin may return your submission if the explanation or evidence is insufficient."
    },

    {
        id: "faq-6",

        question: "How do I edit or update a report status?",

        answer:
            "Open your assigned report through the Overview page and select the appropriate available action. You can submit a resolution or rejection request based on your assessment of the case. Final report statuses are controlled by the Super Admin approval process.",

        note:
            "If your submission is returned, review the feedback, make the necessary corrections, and resubmit your recommendation."
    },

    {
        id: "faq-7",

        question: "How do I add, edit, or remove admin accounts?",

        answer:
            "Only the Super Admin is authorized to manage barangay official accounts. The Super Admin can create new official accounts, update account information, and deactivate existing accounts through the Manage Officials section. Regular barangay officials cannot independently manage other administrator accounts."
    },

    {
        id: "faq-8",

        question: "What if a report has incomplete information?",

        answer:
            "Review the missing details and determine whether the report can still be processed. If clarification is necessary, contact the resident through an available communication channel. Avoid submitting an unsupported resolution or rejection request when important information is still missing.",

        note:
            "Direct requests for additional information through the reporting system are not currently available."
    },

    {
        id: "faq-9",

        question: "What happens if my submission is returned?",

        answer:
            "If the Super Admin returns your resolution or rejection submission, you will receive a notification containing the reason for returning it. Your report will remain In Progress, and your assignment will remain active. Review the feedback, correct the explanation or supporting evidence, and resubmit the appropriate request.",

        note:
            "A returned submission does not mean that the resident's report has been officially rejected."
    },

    {
        id: "faq-10",

        question: "How do I receive report and assignment updates?",

        answer:
            "Click the notification bell in the header to view updates regarding your assigned cases. You may receive notifications when another authorized official assigns a case to you, when your resolution or rejection request is approved, or when your submission is returned by the Super Admin.",

        note:
            "You can mark notifications as read individually or all at once. Read notifications are automatically removed after the configured 30-day retention period, while unread notifications are retained."
    }

];


/* =========================================================
   ADMIN HELP GUIDE PAGE
   ========================================================= */

export default function AdminHelpGuide() {

    const [expandedFAQ, setExpandedFAQ] = useState(null);

    const scrollTargetRef = useRef(null);


    /* =====================================================
       DETECT SELECTED FAQ FROM URL
       ===================================================== */

    useEffect(() => {

        function handleHashChange() {

            const selectedFAQ =
                window.location.hash.replace("#", "");

            const faqExists = faqs.some(
                faq => faq.id === selectedFAQ
            );

            if (faqExists) {

                scrollTargetRef.current = selectedFAQ;

                setExpandedFAQ(selectedFAQ);

            } else {

                scrollTargetRef.current = null;

                setExpandedFAQ(null);

            }

        }

        // Detect selected FAQ when opening the page

        handleHashChange();

        // Detect changes in the URL hash

        window.addEventListener(
            "hashchange",
            handleHashChange
        );

        window.addEventListener(
            "popstate",
            handleHashChange
        );

        return () => {

            window.removeEventListener(
                "hashchange",
                handleHashChange
            );

            window.removeEventListener(
                "popstate",
                handleHashChange
            );

        };

    }, []);


    /* =====================================================
       AUTOMATICALLY SCROLL TO SELECTED FAQ
       ===================================================== */

    useEffect(() => {

        if (
            !expandedFAQ ||
            scrollTargetRef.current !== expandedFAQ
        ) {

            return;

        }

        const frame = requestAnimationFrame(() => {

            const selectedElement =
                document.getElementById(expandedFAQ);

            if (selectedElement) {

                const reducedMotion =
                    window.matchMedia(
                        "(prefers-reduced-motion: reduce)"
                    ).matches;

                selectedElement.scrollIntoView({

                    behavior: reducedMotion
                        ? "auto"
                        : "smooth",

                    block: "start"

                });

            }

            scrollTargetRef.current = null;

        });

        return () => {

            cancelAnimationFrame(frame);

        };

    }, [expandedFAQ]);


    /* =====================================================
       EXPAND AND COLLAPSE FAQ
       ===================================================== */

    function handleFAQClick(faqId) {

        const nextFAQ =
            expandedFAQ === faqId
                ? null
                : faqId;

        scrollTargetRef.current = null;

        setExpandedFAQ(nextFAQ);

        // Update URL without refreshing the page

        const currentURL = new URL(
            window.location.href
        );

        currentURL.hash = nextFAQ || "";

        window.history.replaceState(
            window.history.state,
            "",
            currentURL.toString()
        );

    }


    /* =====================================================
       PAGE CONTENT
       ===================================================== */

    return (

        <main className="admin-help-guide-page">

            <div className="admin-header-help-guide-container">

                {/* Back Button */}

                <Link
                    href="/admin/Admin_Help"
                    className="admin-help-back-button"
                >

                    <FontAwesomeIcon icon={faArrowLeft} />

                    <span>Back to Help</span>

                </Link>


                {/* Page Header */}

                <h1>Help</h1>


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

                    <p className="admin-help-guide-description">

                        Find answers to frequently asked questions
                        about report management and administrative
                        operations.

                    </p>


                    {/* FAQ List */}

                    <div className="admin-help-faq-list">

                        {faqs.map((faq, index) => {

                            const isExpanded =
                                expandedFAQ === faq.id;

                            return (

                                <article
                                    key={faq.id}
                                    id={faq.id}
                                    className={`
                                        admin-help-faq-item
                                        ${isExpanded
                                            ? "expanded"
                                            : ""}
                                    `}
                                >


                                    {/* FAQ Question */}

                                    <h4 className="admin-help-faq-heading">

                                        <button
                                            type="button"
                                            id={`${faq.id}-button`}
                                            className="admin-help-faq-question"
                                            onClick={() =>
                                                handleFAQClick(faq.id)
                                            }
                                            aria-expanded={isExpanded}
                                            aria-controls={`${faq.id}-answer`}
                                        >

                                            <span className="admin-help-faq-number">

                                                Q{index + 1}.

                                            </span>

                                            <span className="admin-help-faq-question-text">

                                                {faq.question}

                                            </span>

                                            <FontAwesomeIcon
                                                icon={faChevronDown}
                                                className={`
                                                    admin-help-faq-arrow
                                                    ${isExpanded
                                                        ? "rotated"
                                                        : ""}
                                                `}
                                            />

                                        </button>

                                    </h4>


                                    {/* Expandable FAQ Answer */}

                                    <div
                                        id={`${faq.id}-answer`}
                                        role="region"
                                        aria-labelledby={`${faq.id}-button`}
                                        aria-hidden={!isExpanded}
                                        className={`
                                            admin-help-faq-answer-wrapper
                                            ${isExpanded
                                                ? "expanded"
                                                : ""}
                                        `}
                                    >

                                        <div className="admin-help-faq-answer-inner">

                                            <div className="admin-help-faq-answer">

                                                <p>

                                                    {faq.answer}

                                                </p>


                                                {/* Additional Important Note */}

                                                {faq.note && (

                                                    <div className="admin-help-faq-note">

                                                        <strong>
                                                            Note:
                                                        </strong>

                                                        <p>

                                                            {faq.note}

                                                        </p>

                                                    </div>

                                                )}

                                            </div>

                                        </div>

                                    </div>

                                </article>

                            );

                        })}

                    </div>

                </div>

            </div>

        </main>

    );

}