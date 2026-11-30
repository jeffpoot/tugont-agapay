"use client";

import { useEffect, useRef, useState } from "react";

import Link from "next/link";

import "@/app/style/resident.css";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faArrowLeft,
    faChevronDown
} from "@fortawesome/free-solid-svg-icons";

/* =========================================================
   RESIDENT FAQ DATA
   ========================================================= */

const faqs = [

    {
        id: "faq-1",

        question: "How to file a report?",

        answer:
            "Go to the New Report section and choose between Community Complaint and Disaster Report. Complete the required information, provide the incident location, attach supporting photos when available, review your report, and click Submit."
    },

    {
        id: "faq-2",

        question: "How to check report status?",

        answer:
            "Go to the Report History page to view your submitted reports and their current statuses. Click View Details to see additional information about a report. You can also check the notification bell for updates regarding official assignments, resolutions, and rejections."
    },

    {
        id: "faq-3",

        question: "How to edit my report?",

        answer:
            "Open Report History and select the report you want to edit. Reports can only be edited while their status is Pending. Update the necessary information and save your changes. Once the report is accepted and marked as In Progress, editing will no longer be available."
    },

    {
        id: "faq-4",

        question: "How to delete my report?",

        answer:
            "Go to Report History and open the pending report you wish to cancel. Select the cancellation option, if available, and confirm your decision. Reports that are already being processed or have been finalized cannot be canceled or deleted to maintain the integrity and accuracy of the barangay's official records."
    },

    {
        id: "faq-5",

        question: "How to change my password?",

        answer:
            "Go to User Settings and select Change Password. Follow the required verification steps, enter your new password, and confirm the changes. Always use a secure password and avoid sharing your login credentials."
    },

    {
        id: "faq-6",

        question: "How to update my profile information?",

        answer:
            "Go to User Settings and select the edit option beside the information you want to update. You may update your available personal information, such as your name, contact number, address, and profile picture. Save your changes once you are finished."
    },

    {
        id: "faq-7",

        question: "What are the report status meanings?",

        answer:
            "Each report has a status that indicates its current progress.",

        statuses: [

            {
                name: "Pending",
                className: "pending",
                description:
                    "Your report has been submitted and is awaiting review."
            },

            {
                name: "In Progress",
                className: "in-progress",
                description:
                    "A barangay official has accepted or been assigned to your report. Action is currently being taken."
            },

            {
                name: "Resolved",
                className: "resolved",
                description:
                    "The reported concern has been addressed and the resolution has been approved by the Super Admin."
            },

            {
                name: "Rejected",
                className: "rejected",
                description:
                    "The rejection request has been approved by the Super Admin. Check your report details for further information."
            }

        ]
    },

    {
        id: "faq-8",

        question: "Who can access this system?",

        answer:
            "Tugon't Agapay is designed for registered residents and authorized barangay personnel. Residents can submit community complaints and disaster reports, monitor their progress, and receive updates. Access to system features and functionalities is determined by each user's assigned role to ensure secure and organized operations."
    }

];


/* =========================================================
   RESIDENT HELP GUIDE PAGE
   ========================================================= */

export default function HelpGuide() {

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

        // Detect FAQ when opening the page

        handleHashChange();

        // Detect changes in URL hash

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

        // Update the URL without refreshing the page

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

        <main className="resident-help-guide-page">

            <div className="resident-header-help-guide-container">

                {/* Back Button */}

                <Link
                    href="/resident/Help"
                    className="resident-help-back-button"
                >

                    <FontAwesomeIcon icon={faArrowLeft} />

                    <span>Back</span>

                </Link>


                {/* Page Header */}

                <h1>Help</h1>

                <h3>Frequently Asked Questions</h3>


                {/* FAQ Container */}

                <div className="resident-help-guide-container">

                    <h3>Resident Help</h3>

                    <p className="resident-help-guide-description">

                        Find answers to frequently asked questions
                        about Tugon&apos;t Agapay.

                    </p>


                    {/* FAQ List */}

                    <div className="resident-help-faq-list">

                        {faqs.map((faq, index) => {

                            const isExpanded =
                                expandedFAQ === faq.id;

                            return (

                                <article
                                    key={faq.id}
                                    id={faq.id}
                                    className={`
                                        resident-help-faq-item
                                        ${isExpanded
                                            ? "expanded"
                                            : ""}
                                    `}
                                >

                                    {/* FAQ QUESTION */}

                                    <h4 className="resident-help-faq-heading">

                                        <button
                                            type="button"
                                            id={`${faq.id}-button`}
                                            className="resident-help-faq-question"
                                            onClick={() =>
                                                handleFAQClick(faq.id)
                                            }
                                            aria-expanded={isExpanded}
                                            aria-controls={`${faq.id}-answer`}
                                        >

                                            <span className="resident-help-faq-number">

                                                Q{index + 1}.

                                            </span>

                                            <span className="resident-help-faq-question-text">

                                                {faq.question}

                                            </span>

                                            <FontAwesomeIcon
                                                icon={faChevronDown}
                                                className={`
                                                    resident-help-faq-arrow
                                                    ${isExpanded
                                                        ? "rotated"
                                                        : ""}
                                                `}
                                            />

                                        </button>

                                    </h4>


                                    {/* FAQ ANSWER */}

                                    <div
                                        id={`${faq.id}-answer`}
                                        role="region"
                                        aria-labelledby={`${faq.id}-button`}
                                        aria-hidden={!isExpanded}
                                        className={`
                                            resident-help-faq-answer-wrapper
                                            ${isExpanded
                                                ? "expanded"
                                                : ""}
                                        `}
                                    >

                                        <div className="resident-help-faq-answer-inner">

                                            <div className="resident-help-faq-answer">

                                                <p>{faq.answer}</p>


                                                {/* Status Guide for FAQ 7 */}

                                                {faq.statuses && (

                                                    <div className="resident-help-faq-status-list">

                                                        {faq.statuses.map(
                                                            status => (

                                                                <div
                                                                    key={status.name}
                                                                    className="resident-help-faq-status-row"
                                                                >

                                                                    <span
                                                                        className={`
                                                                            resident-help-status
                                                                            ${status.className}
                                                                        `}
                                                                    >

                                                                        {status.name}

                                                                    </span>

                                                                    <p>
                                                                        {status.description}
                                                                    </p>

                                                                </div>

                                                            )
                                                        )}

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