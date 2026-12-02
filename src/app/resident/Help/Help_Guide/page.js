"use client";

import {
    useEffect,
    useRef,
    useState
} from "react";

import Link from "next/link";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faArrowLeft,
    faChevronDown
} from "@fortawesome/free-solid-svg-icons";

import {
    residentFAQs
} from "@/lib/resident/helpContent";

/* =========================================================
   FAQ UTILITIES
   ========================================================= */

function getFAQFromHash() {

    const hash =
        window.location.hash.slice(1);

    const exists = residentFAQs.some(
        faq => faq.id === hash
    );

    return exists ? hash : null;
}

function scrollToFAQ(faqId) {

    const element =
        document.getElementById(faqId);

    if (!element) return;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    element.scrollIntoView({
        behavior: reducedMotion
            ? "auto"
            : "smooth",
        block: "start"
    });
}

/* =========================================================
   RESIDENT HELP GUIDE PAGE
   ========================================================= */

export default function HelpGuide() {

    const [expandedFAQ, setExpandedFAQ] =
        useState(null);

    const scrollTargetRef =
        useRef(null);

    const animationFrameRef =
        useRef(null);

    /* =====================================================
       DETECT SELECTED FAQ FROM URL
       ===================================================== */

    useEffect(() => {

        function handleHashChange() {

            const selectedFAQ =
                getFAQFromHash();

            scrollTargetRef.current =
                selectedFAQ;

            setExpandedFAQ(selectedFAQ);

            /*
             * Handle repeated navigation to the
             * same FAQ even when its state has
             * not changed.
             */

            if (animationFrameRef.current !== null) {

                cancelAnimationFrame(
                    animationFrameRef.current
                );

            }

            if (selectedFAQ) {

                animationFrameRef.current =
                    requestAnimationFrame(() => {

                        scrollToFAQ(selectedFAQ);

                        animationFrameRef.current = null;

                    });

            }

        }

        handleHashChange();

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

            if (animationFrameRef.current !== null) {

                cancelAnimationFrame(
                    animationFrameRef.current
                );

            }

        };

    }, []);

    /* =====================================================
       SCROLL AFTER EXPANDING THE LINKED FAQ
       ===================================================== */

    useEffect(() => {

        if (
            !expandedFAQ ||
            scrollTargetRef.current !== expandedFAQ
        ) {
            return;
        }

        if (animationFrameRef.current !== null) {

            cancelAnimationFrame(
                animationFrameRef.current
            );

            animationFrameRef.current = null;

        }

        const frame = requestAnimationFrame(() => {

            scrollToFAQ(expandedFAQ);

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

        if (animationFrameRef.current !== null) {

            cancelAnimationFrame(
                animationFrameRef.current
            );

            animationFrameRef.current = null;

        }

        setExpandedFAQ(nextFAQ);

        /*
         * Keep the selected FAQ reflected in the URL
         * without creating an additional history entry.
         */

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
       PAGE INTERFACE
       ===================================================== */

    return (
        <main className="resident-help-guide-page">

            <div className="resident-header-help-guide-container">

                {/* =========================================
                   BACK BUTTON
                   ========================================= */}

                <Link
                    href="/resident/Help"
                    className="resident-help-back-button"
                >

                    <FontAwesomeIcon
                        icon={faArrowLeft}
                        aria-hidden="true"
                    />

                    <span>Back</span>

                </Link>

                {/* =========================================
                   PAGE HEADER
                   ========================================= */}

                <h1>Help</h1>

                <h3>
                    Frequently Asked Questions
                </h3>

                {/* =========================================
                   FAQ CONTAINER
                   ========================================= */}

                <div className="resident-help-guide-container">

                    <h3>Resident Help</h3>

                    <p className="resident-help-guide-description">

                        Find answers to frequently asked questions
                        about Tugon&apos;t Agapay.

                    </p>

                    {/* =====================================
                       FAQ LIST
                       ===================================== */}

                    <div className="resident-help-faq-list">

                        {residentFAQs.map((faq, index) => {

                            const isExpanded =
                                expandedFAQ === faq.id;

                            const buttonId =
                                `${faq.id}-button`;

                            const answerId =
                                `${faq.id}-answer`;

                            return (

                                <article
                                    key={faq.id}
                                    id={faq.id}
                                    className={`resident-help-faq-item ${
                                        isExpanded
                                            ? "expanded"
                                            : ""
                                    }`}
                                >

                                    {/* FAQ Question */}

                                    <h4 className="resident-help-faq-heading">

                                        <button
                                            type="button"
                                            id={buttonId}
                                            className="resident-help-faq-question"
                                            onClick={() =>
                                                handleFAQClick(faq.id)
                                            }
                                            aria-expanded={isExpanded}
                                            aria-controls={answerId}
                                        >

                                            <span className="resident-help-faq-number">

                                                Q{index + 1}.

                                            </span>

                                            <span className="resident-help-faq-question-text">

                                                {faq.question}

                                            </span>

                                            <FontAwesomeIcon
                                                icon={faChevronDown}
                                                aria-hidden="true"
                                                className={`resident-help-faq-arrow ${
                                                    isExpanded
                                                        ? "rotated"
                                                        : ""
                                                }`}
                                            />

                                        </button>

                                    </h4>

                                    {/* FAQ Answer */}

                                    <div
                                        id={answerId}
                                        role="region"
                                        aria-labelledby={buttonId}
                                        aria-hidden={!isExpanded}
                                        className={`resident-help-faq-answer-wrapper ${
                                            isExpanded
                                                ? "expanded"
                                                : ""
                                        }`}
                                    >

                                        <div className="resident-help-faq-answer-inner">

                                            <div className="resident-help-faq-answer">

                                                <p>
                                                    {faq.answer}
                                                </p>

                                                {/* =====================
                                                   REPORT STATUS GUIDE
                                                   ===================== */}

                                                {faq.statuses && (

                                                    <div className="resident-help-faq-status-list">

                                                        {faq.statuses.map(
                                                            status => (

                                                                <div
                                                                    key={status.name}
                                                                    className="resident-help-faq-status-row"
                                                                >

                                                                    <span
                                                                        className={`resident-help-status ${status.className}`}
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