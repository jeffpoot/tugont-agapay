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

import {
    reportStatuses,
    reportingSteps,
    residentFAQs,
    supportInformation,
    emergencyHotlines
} from "@/lib/resident/helpContent";

/* =========================================================
   CONTACT INFORMATION
   ========================================================= */

const supportItems = [
    {
        icon: faEnvelope,
        title: "Email Support",
        value: supportInformation.email
    },
    {
        icon: faPhone,
        title: "Phone Support",
        value: supportInformation.phone
    },
    {
        icon: faClock,
        title: "Support Hours",
        value: supportInformation.hours
    },
    {
        icon: faLocationDot,
        title: "Visit Our Office",
        value: supportInformation.address
    }
];

/* =========================================================
   RESIDENT HELP PAGE
   ========================================================= */

export default function Help() {
    return (
        <main>

            {/* Page Header */}

            <div className="resident-header-help-container">

                <h1>Help</h1>

                <p>Find answers and support</p>

            </div>

            {/* =============================================
               HOW TO REPORT AN ISSUE
               ============================================= */}

            <div className="resident-first-help-container">

                <FontAwesomeIcon
                    icon={faBookOpenReader}
                    aria-hidden="true"
                />

                <h2>How to Report an Issue</h2>

                <p>
                    A simple step-by-step guide to reporting issues.
                </p>

                {reportingSteps.map(step => (

                    <div key={step}>

                        <FontAwesomeIcon
                            icon={faRightLong}
                            aria-hidden="true"
                        />

                        <p>{step}</p>

                    </div>

                ))}

            </div>

            {/* =============================================
               REPORT STATUS GUIDE
               ============================================= */}

            <div className="resident-second-help-container">

                <FontAwesomeIcon
                    icon={faFileLines}
                    aria-hidden="true"
                />

                <h2>Report Status Guide</h2>

                <p>What each status label means</p>

                <table aria-label="Report status meanings">

                    <thead>

                        <tr>

                            <th scope="col">
                                Status
                            </th>

                            <th scope="col">
                                Meaning
                            </th>

                        </tr>

                    </thead>

                    <tbody>

                        {reportStatuses.map(status => (

                            <tr key={status.name}>

                                <td>
                                    {status.name}
                                </td>

                                <td>
                                    {status.description}
                                </td>

                            </tr>

                        ))}

                    </tbody>

                </table>

            </div>

            {/* =============================================
               FREQUENTLY ASKED QUESTIONS
               ============================================= */}

            <div className="resident-third-help-container">

                <FontAwesomeIcon
                    icon={faCircleQuestion}
                    aria-hidden="true"
                />

                <h2>Frequently Asked Questions</h2>

                <p>
                    Find answers to common questions about our services.
                </p>

                {residentFAQs.map(faq => (

                    <Link
                        key={faq.id}
                        href={`/resident/Help/Help_Guide#${faq.id}`}
                        className="resident-faq-link"
                        scroll={false}
                    >

                        <p>
                            {faq.question}
                        </p>

                        <FontAwesomeIcon
                            icon={faAngleRight}
                            aria-hidden="true"
                        />

                    </Link>

                ))}

            </div>

            {/* =============================================
               CONTACT SUPPORT
               ============================================= */}

            <div className="resident-fourth-help-container">

                <div>

                    <FontAwesomeIcon
                        icon={faHeadphones}
                        aria-hidden="true"
                    />

                    <h2>Contact Support</h2>

                    <p>
                        For problems with the system, contact
                        your barangay office for assistance.
                    </p>

                </div>

                {supportItems.map(item => (

                    <div key={item.title}>

                        <FontAwesomeIcon
                            icon={item.icon}
                            aria-hidden="true"
                        />

                        <h2>
                            {item.title}
                        </h2>

                        <p>
                            {item.value ||
                                "Contact the barangay office for details."}
                        </p>

                    </div>

                ))}

                {/* =========================================
                   EMERGENCY HOTLINES
                   ========================================= */}

                <div>

                    <FontAwesomeIcon
                        icon={faTriangleExclamation}
                        aria-hidden="true"
                    />

                    <h2>Philippine Emergency Hotlines</h2>

                    <p>
                        For immediate threats to life, safety,
                        or property, contact emergency services
                        directly. Do not wait for a report
                        submitted through this platform to
                        be processed.
                    </p>

                </div>

                {emergencyHotlines.map(hotline => (

                    <div key={hotline.name}>

                        <p>
                            {hotline.name}
                        </p>

                        <p>

                            <a
                                href={hotline.href}
                                aria-label={`Call ${hotline.name} at ${hotline.number}`}
                            >
                                {hotline.number}
                            </a>

                        </p>

                    </div>

                ))}

                {/* Official Emergency Directory */}

                <div>

                    <p>
                        Additional emergency contact information
                        is available through the official
                        Philippine government directory.
                    </p>

                    <p>

                        <a
                            href="https://ehotlines.e.gov.ph/"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            View Emergency Hotline Directory
                        </a>

                    </p>

                </div>

            </div>

        </main>
    );
}