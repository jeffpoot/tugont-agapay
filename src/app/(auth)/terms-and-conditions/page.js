"use client";

import Link from "next/link";

import "@/app/style/auth.css";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import {
    faXmark,
    faArrowLeft,
    faFileLines,
    faShieldHalved
} from "@fortawesome/free-solid-svg-icons";

export default function TermsAndConditions() {

    return (
        <main className="terms-page">

            {/* =================================================
                SYSTEM HEADER
            ================================================= */}

            <header className="terms-header">

                <div className="terms-header-content">

                    <h1>Tugon't Agapay</h1>

                    <p>
                        Community Complaint and Disaster Report System
                    </p>

                </div>

            </header>


            {/* =================================================
                MAIN CONTAINER
            ================================================= */}

            <div className="terms-container">

                {/* Close Terms and Conditions */}

                <button type="button" className="terms-back-link" onClick={() => window.close()}>
                    <FontAwesomeIcon icon={faXmark} />
                    <p>Close Terms and Conditions</p>
                </button>


                {/* =================================================
                    TERMS AND CONDITIONS CARD
                ================================================= */}

                <article className="terms-card">


                    {/* Document Header */}

                    <div className="terms-document-header">

                        <div className="terms-document-icon">

                            <FontAwesomeIcon icon={faFileLines} />

                        </div>

                        <div className="terms-document-title">

                            <h1>Terms and Conditions</h1>

                            <p>
                                Version 1.0 | Academic Prototype
                            </p>

                        </div>

                    </div>


                    {/* Introduction */}

                    <div className="terms-introduction">

                        <p>
                            Please read these Terms and Conditions
                            carefully before registering an account,
                            accessing, or using Tugon't Agapay.
                            These terms establish the responsibilities,
                            limitations, and acceptable use requirements
                            governing the Community Complaint and
                            Disaster Report System.
                        </p>

                    </div>


                    {/* =================================================
                        DOCUMENT CONTENT
                    ================================================= */}

                    <div className="terms-content">


                        {/* =========================================
                            SECTION 1
                            INTRODUCTION AND ACCEPTANCE OF TERMS
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                1. Introduction and Acceptance of Terms
                            </h2>

                            <p>
                                Welcome to Tugon't Agapay, a web-based
                                Community Complaint and Disaster Report
                                System designed to facilitate communication
                                between residents and barangay authorities
                                through a centralized platform for reporting,
                                monitoring, and managing community concerns
                                and disaster-related incidents.
                            </p>

                            <p>
                                By registering an account, accessing, or
                                using the system, you acknowledge that you
                                have read, understood, and agreed to these
                                Terms and Conditions. If you do not agree
                                with these terms, you should discontinue
                                your use of the system.
                            </p>

                            <p>
                                These Terms and Conditions apply to all
                                users, including residents, Barangay
                                Officials, Super Administrators, and
                                other authorized personnel.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 2
                            NATURE AND PURPOSE OF THE SYSTEM
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                2. Nature and Purpose of the System
                            </h2>

                            <p>
                                Tugon't Agapay is developed as an academic
                                prototype intended to demonstrate how
                                digital technology can improve community
                                reporting, administrative coordination,
                                transparency, and accountability within
                                a barangay.
                            </p>

                            <p>
                                The system is designed to:
                            </p>

                            <ul className="terms-list">

                                <li>
                                    <p>
                                        Provide residents with an accessible
                                        platform for submitting community
                                        complaints and disaster reports.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Assist Barangay Officials in reviewing,
                                        managing, and addressing reported
                                        concerns.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Enable Super Administrators to review
                                        and approve administrative decisions.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Allow residents to monitor the
                                        progress and status of their
                                        submitted reports.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Maintain organized records for
                                        documentation, monitoring, and
                                        administrative purposes.
                                    </p>
                                </li>

                            </ul>

                            <p>
                                Unless formally adopted and authorized by
                                a barangay or relevant government authority,
                                Tugon't Agapay shall not be represented as
                                an official government reporting platform.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 3
                            USER ELIGIBILITY
                        ========================================= */}

                        <section className="terms-section">

                            <h2>3. User Eligibility</h2>

                            <p>
                                The system is intended for residents within
                                its designated area of coverage, authorized
                                Barangay Officials, Super Administrators,
                                and individuals permitted to participate
                                in academic testing and evaluation.
                            </p>

                            <p>
                                Individuals below eighteen (18) years of
                                age should use the system with appropriate
                                parental or legal guardian guidance and
                                permission, subject to applicable legal
                                requirements.
                            </p>

                            <p>
                                Users must provide accurate information
                                when registering and must not impersonate
                                another individual or misrepresent their
                                identity, authority, or affiliation.
                            </p>

                            <p>
                                Additional eligibility requirements may
                                be established by the responsible authority
                                upon formal deployment.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 4
                            ACCOUNT REGISTRATION AND SECURITY
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                4. Account Registration and Security
                            </h2>

                            <p>
                                Users may be required to create an account
                                before accessing certain system features.
                            </p>

                            <p>
                                By registering an account, users agree to:
                            </p>

                            <ul className="terms-list">

                                <li>
                                    <p>
                                        Provide accurate, complete, and
                                        truthful account information.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Maintain and update their personal
                                        information when necessary.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Keep their login credentials
                                        confidential and secure.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Avoid sharing their accounts with
                                        unauthorized individuals.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Immediately report suspected
                                        unauthorized access or account misuse.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Accept responsibility for their own
                                        authorized activities within the system.
                                    </p>
                                </li>

                            </ul>

                            <p>
                                Users must not attempt to access another
                                person's account or obtain unauthorized
                                administrative privileges.
                            </p>

                            <p>
                                The system may implement authentication,
                                session management, and other security
                                measures to protect user accounts and
                                information.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 5
                            USER ROLES AND RESPONSIBILITIES
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                5. User Roles and Responsibilities
                            </h2>


                            {/* Residents */}

                            <div className="terms-subsection">

                                <h3>5.1 Residents</h3>

                                <p>
                                    Residents are responsible for submitting
                                    legitimate reports concerning community
                                    complaints, public concerns, and
                                    disaster-related incidents.
                                </p>

                                <p>
                                    Residents must provide accurate
                                    descriptions, relevant locations, and
                                    appropriate supporting evidence whenever
                                    necessary.
                                </p>

                                <p>
                                    Residents may monitor their submitted
                                    reports, update eligible pending reports,
                                    and cancel reports when permitted by
                                    the system.
                                </p>

                                <p>
                                    Residents must not interfere with
                                    administrative review procedures or
                                    attempt to manipulate the outcome
                                    of a report.
                                </p>

                            </div>


                            {/* Barangay Officials */}

                            <div className="terms-subsection">

                                <h3>5.2 Barangay Officials</h3>

                                <p>
                                    Barangay Officials are responsible for
                                    reviewing, accepting, investigating,
                                    and managing reports assigned to them.
                                </p>

                                <p>
                                    They must:
                                </p>

                                <ul className="terms-list">

                                    <li>
                                        <p>
                                            Handle reports fairly, responsibly,
                                            and professionally.
                                        </p>
                                    </li>

                                    <li>
                                        <p>
                                            Access resident information only
                                            for authorized administrative
                                            purposes.
                                        </p>
                                    </li>

                                    <li>
                                        <p>
                                            Provide truthful and sufficient
                                            explanations when submitting
                                            resolution or rejection requests.
                                        </p>
                                    </li>

                                    <li>
                                        <p>
                                            Submit relevant supporting evidence
                                            whenever necessary.
                                        </p>
                                    </li>

                                    <li>
                                        <p>
                                            Comply with feedback and revision
                                            requests issued by the Super
                                            Administrator.
                                        </p>
                                    </li>

                                    <li>
                                        <p>
                                            Maintain the confidentiality of
                                            personal information and report
                                            records.
                                        </p>
                                    </li>

                                </ul>

                                <p>
                                    Barangay Officials must not misuse their
                                    administrative privileges, alter records
                                    without authorization, or disclose
                                    confidential information for personal
                                    purposes.
                                </p>

                            </div>


                            {/* Super Administrators */}

                            <div className="terms-subsection">

                                <h3>5.3 Super Administrators</h3>

                                <p>
                                    Super Administrators are responsible
                                    for overseeing report management and
                                    reviewing administrative decisions
                                    submitted by Barangay Officials.
                                </p>

                                <p>
                                    They may approve submitted resolutions
                                    or rejection requests, or return
                                    submissions for further review
                                    and correction.
                                </p>

                                <p>
                                    Super Administrators must exercise
                                    their authority responsibly, maintain
                                    impartiality, preserve administrative
                                    accountability, and ensure that decisions
                                    are supported by appropriate information.
                                </p>

                                <p>
                                    Administrative privileges must not be
                                    used to manipulate records, conceal
                                    misconduct, or gain unauthorized
                                    access to personal information.
                                </p>

                            </div>

                        </section>


                        {/* =========================================
                            SECTION 6
                            REPORT SUBMISSION GUIDELINES
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                6. Report Submission Guidelines
                            </h2>

                            <p>
                                Users must ensure that submitted reports
                                are accurate, relevant, and made in
                                good faith.
                            </p>

                            <p>
                                Reports should contain sufficient information
                                to assist authorized personnel in understanding
                                and evaluating the reported concern.
                            </p>

                            <p>
                                Depending on the nature of the incident,
                                users may be required to provide:
                            </p>

                            <ul className="terms-list">

                                <li>
                                    <p>
                                        A report title and appropriate category.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        A clear description of the concern
                                        or incident.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        The location of the reported incident.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        The date and time of occurrence.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Relevant photographs, documents,
                                        or other supporting evidence.
                                    </p>
                                </li>

                            </ul>

                            <p>
                                Users must not knowingly submit fabricated,
                                misleading, exaggerated, or malicious reports.
                            </p>

                            <p>
                                Reports that contain insufficient information,
                                fall outside the system's designated jurisdiction,
                                violate these Terms and Conditions, or cannot
                                be reasonably verified may be rejected
                                following administrative review.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 7
                            SUPPORTING EVIDENCE AND UPLOADED CONTENT
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                7. Supporting Evidence and Uploaded Content
                            </h2>

                            <p>
                                Users may upload photographs, documents,
                                and other permitted files to support
                                their reports.
                            </p>

                            <p>
                                By uploading content, users confirm that
                                they have the necessary rights, permission,
                                or other lawful basis to submit such materials.
                            </p>

                            <p>
                                Uploaded content must:
                            </p>

                            <ul className="terms-list">

                                <li>
                                    <p>
                                        Be relevant to the reported incident.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Accurately represent the circumstances
                                        being reported.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Comply with applicable file type
                                        and size restrictions.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Respect the privacy, dignity, and
                                        rights of other individuals.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Be free from malicious software
                                        or harmful digital content.
                                    </p>
                                </li>

                            </ul>

                            <p>
                                Users must avoid unnecessarily exposing
                                personal information, private property,
                                confidential documents, or identifiable
                                individuals when such information is not
                                relevant to the reported concern.
                            </p>

                            <p>
                                Submitted evidence may be accessed and
                                processed by authorized personnel for
                                legitimate report evaluation, documentation,
                                and administrative purposes.
                            </p>

                            <p>
                                Uploading evidence does not transfer ownership
                                of the original material to the system.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 8
                            REPORT PROCESSING AND ADMINISTRATIVE DECISIONS
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                8. Report Processing and Administrative Decisions
                            </h2>

                            <p>
                                Reports submitted through Tugon't Agapay
                                are subject to review and administrative
                                processing.
                            </p>

                            <p>
                                The system uses the following primary
                                report statuses:
                            </p>


                            {/* Pending */}

                            <div className="terms-subsection">

                                <h3>Pending</h3>

                                <p>
                                    The report has been submitted and is
                                    awaiting acceptance or initial
                                    administrative action.
                                </p>

                            </div>


                            {/* In Progress */}

                            <div className="terms-subsection">

                                <h3>In Progress</h3>

                                <p>
                                    The report has been accepted and is
                                    being reviewed, investigated, or
                                    addressed by an assigned Barangay
                                    Official.
                                </p>

                            </div>


                            {/* Resolved */}

                            <div className="terms-subsection">

                                <h3>Resolved</h3>

                                <p>
                                    The submitted resolution has received
                                    the required administrative approval
                                    and has been recorded as the final
                                    outcome of the report.
                                </p>

                            </div>


                            {/* Rejected */}

                            <div className="terms-subsection">

                                <h3>Rejected</h3>

                                <p>
                                    The submitted rejection request has
                                    received the required administrative
                                    approval and has been recorded as
                                    the final outcome of the report.
                                </p>

                            </div>

                            <p>
                                During the review process, a submission
                                may also be identified as:
                            </p>


                            {/* Awaiting Approval */}

                            <div className="terms-subsection">

                                <h3>
                                    Awaiting Super Admin Approval
                                </h3>

                                <p>
                                    A resolution or rejection request has
                                    been submitted by the assigned Barangay
                                    Official and is awaiting review by
                                    the Super Administrator.
                                </p>

                            </div>


                            {/* Returned for Revision */}

                            <div className="terms-subsection">

                                <h3>Returned for Revision</h3>

                                <p>
                                    A submitted resolution or rejection
                                    request has been returned by the
                                    Super Administrator for further
                                    clarification, correction, or
                                    additional supporting information.
                                </p>

                            </div>

                            <p>
                                These indicators describe the administrative
                                review of a submission and do not independently
                                change the original report's status.
                            </p>

                            <p>
                                A returned submission remains associated
                                with an In Progress report until a revised
                                decision is submitted and approved.
                            </p>

                            <p>
                                The submission of a report does not guarantee
                                its acceptance, resolution, or completion
                                within a specific period.
                            </p>

                            <p>
                                A resolved status represents the recorded
                                administrative outcome and does not
                                necessarily guarantee that every underlying
                                concern has been permanently eliminated.
                            </p>

                            <p>
                                A rejected report does not prevent the
                                reporting individual from pursuing other
                                appropriate and lawful reporting channels.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 9
                            REPORT CANCELLATION, ARCHIVING,
                            AND DATA RETENTION
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                9. Report Cancellation, Archiving,
                                and Data Retention
                            </h2>

                            <p>
                                Users may cancel eligible reports in accordance
                                with the system's functionality and applicable
                                administrative procedures.
                            </p>

                            <p>
                                Cancellation does not necessarily result
                                in the permanent deletion of a report.
                                Cancelled reports may be archived and
                                retained within the system for legitimate
                                documentation, accountability, security,
                                and record-management purposes.
                            </p>

                            <p>
                                Resolved and rejected reports may likewise
                                be retained as part of the system's
                                administrative records.
                            </p>

                            <p>
                                Previous submissions, supporting evidence,
                                review decisions, and revision feedback
                                may be preserved to maintain the integrity
                                and traceability of the report management
                                process.
                            </p>

                            <p>
                                Personal information and report records
                                shall be retained only for as long as
                                reasonably necessary to fulfill their
                                legitimate purposes or comply with
                                applicable legal and administrative
                                requirements.
                            </p>

                            <p>
                                Permanent deletion, anonymization, or
                                disposal of records shall be subject to
                                authorized procedures and applicable laws.
                            </p>

                            <p>
                                The availability of archived records does
                                not authorize unrestricted access,
                                disclosure, or use of their contents.
                            </p>

                            <p>
                                Specific retention periods and disposal
                                procedures shall be established by the
                                responsible system operator prior to
                                formal deployment.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 10
                            PRIVACY AND DATA PROTECTION
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                10. Privacy and Data Protection
                            </h2>

                            <p>
                                Tugon't Agapay recognizes the importance
                                of protecting users' personal information
                                and respecting their privacy.
                            </p>

                            <p>
                                The system may process information
                                necessary for account management and
                                report administration, including names,
                                contact details, profile photographs,
                                addresses, incident locations, report
                                descriptions, and supporting evidence.
                            </p>

                            <p>
                                Personal information shall be handled
                                in accordance with applicable privacy
                                laws, including Republic Act No. 10173,
                                otherwise known as the Data Privacy Act
                                of 2012, and its implementing rules
                                and regulations.
                            </p>

                            <p>
                                Access to personal information shall be
                                limited to authorized individuals and
                                legitimate purposes.
                            </p>

                            <p>
                                Users retain applicable rights concerning
                                their personal information, including the
                                right to be informed, access their
                                information, request correction, object
                                to certain processing activities, and
                                request deletion or blocking where
                                legally applicable.
                            </p>

                            <p>
                                Further information regarding data collection,
                                processing, storage, disclosure, retention,
                                and privacy rights shall be provided in
                                the system's separate Privacy Policy.
                            </p>

                            <p>
                                Acceptance of these Terms and Conditions
                                does not constitute unrestricted consent
                                to all forms of personal data processing.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 11
                            PROHIBITED ACTIVITIES
                        ========================================= */}

                        <section className="terms-section">

                            <h2>11. Prohibited Activities</h2>

                            <p>
                                Users are prohibited from engaging in
                                activities that compromise the integrity,
                                security, reliability, or intended
                                purpose of the system.
                            </p>

                            <p>
                                Prohibited activities include, but are
                                not limited to:
                            </p>

                            <ul className="terms-list">

                                <li>
                                    <p>
                                        Submitting knowingly false,
                                        fraudulent, or malicious reports.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Harassing, threatening, intimidating,
                                        or defaming other individuals.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Impersonating residents, Barangay
                                        Officials, or authorized personnel.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Accessing accounts, administrative
                                        features, or confidential information
                                        without authorization.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Uploading unlawful, harmful,
                                        offensive, or malicious content.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Submitting repetitive or unrelated
                                        reports intended to disrupt
                                        system operations.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Manipulating report statuses,
                                        supporting evidence, or
                                        administrative records.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Attempting to bypass authentication
                                        or security mechanisms.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Exploiting system vulnerabilities
                                        or interfering with normal
                                        operations.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Collecting or disclosing other
                                        users' personal information
                                        without a lawful basis.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Using the system for unlawful
                                        activities or purposes unrelated
                                        to community reporting.
                                    </p>
                                </li>

                            </ul>

                            <p>
                                Suspected misuse may be investigated
                                and addressed through appropriate
                                administrative procedures.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 12
                            EMERGENCY AND DISASTER REPORTING DISCLAIMER
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                12. Emergency and Disaster Reporting Disclaimer
                            </h2>

                            <p>
                                Tugon't Agapay is intended to facilitate
                                community reporting and administrative
                                coordination. It is not designed to
                                replace emergency response services.
                            </p>

                            <p>
                                Submitting a disaster report through the
                                system does not guarantee immediate
                                assistance, emergency dispatch, rescue
                                operations, or intervention by the
                                appropriate authorities.
                            </p>

                            <p>
                                In situations involving immediate danger,
                                serious injury, fire, life-threatening
                                emergencies, or urgent disaster-related
                                incidents, users must directly contact
                                the appropriate emergency services
                                or local authorities.
                            </p>

                            <p>
                                <strong>
                                    Users must not rely exclusively on
                                    the system when immediate assistance
                                    is required.
                                </strong>
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 13
                            THIRD-PARTY SERVICES
                        ========================================= */}

                        <section className="terms-section">

                            <h2>13. Third-Party Services</h2>

                            <p>
                                The system may utilize third-party services
                                to support its functionality, including
                                authentication providers, database and
                                storage services, mapping platforms,
                                and other technical infrastructure.
                            </p>

                            <p>
                                These services may operate under their
                                own terms, conditions, and privacy
                                policies.
                            </p>

                            <p>
                                The availability and functionality of
                                certain system features may depend
                                on these external services.
                            </p>

                            <p>
                                Users are encouraged to review the
                                applicable policies of third-party
                                services when using features that
                                interact with them.
                            </p>

                            <p>
                                The use of third-party services does
                                not remove the system operator's
                                applicable responsibilities concerning
                                the protection of personal information.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 14
                            SYSTEM AVAILABILITY AND MAINTENANCE
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                14. System Availability and Maintenance
                            </h2>

                            <p>
                                Reasonable efforts shall be made to
                                maintain the availability, functionality,
                                and security of the system.
                            </p>

                            <p>
                                However, uninterrupted access cannot
                                be guaranteed.
                            </p>

                            <p>
                                The system may experience temporary
                                interruptions due to:
                            </p>

                            <ul className="terms-list">

                                <li>
                                    <p>Scheduled maintenance.</p>
                                </li>

                                <li>
                                    <p>
                                        Software updates and improvements.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Internet connectivity problems.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Server or database interruptions.
                                    </p>
                                </li>

                                <li>
                                    <p>Third-party service outages.</p>
                                </li>

                                <li>
                                    <p>
                                        Technical errors or unforeseen
                                        circumstances.
                                    </p>
                                </li>

                            </ul>

                            <p>
                                As an academic prototype, certain features
                                may be modified, temporarily unavailable,
                                or subject to further development
                                and evaluation.
                            </p>

                            <p>
                                Users are encouraged to report technical
                                issues through the appropriate support
                                channels when available.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 15
                            LIMITATION OF LIABILITY
                        ========================================= */}

                        <section className="terms-section">

                            <h2>15. Limitation of Liability</h2>

                            <p>
                                To the extent permitted by applicable
                                law, the system and its developers
                                shall not be responsible for losses
                                or damages arising solely from
                                circumstances reasonably beyond their
                                control, including unauthorized user
                                activities, inaccurate user-submitted
                                information, external service interruptions,
                                or improper reliance on the system as
                                an emergency response service.
                            </p>

                            <p>
                                The system does not independently guarantee
                                the accuracy of every submitted report
                                or the effectiveness of every
                                administrative action.
                            </p>

                            <p>
                                Responsibility for official investigations,
                                interventions, and administrative decisions
                                shall remain with the appropriate
                                authorized individuals or institutions,
                                where applicable.
                            </p>

                            <p>
                                Nothing in these Terms and Conditions
                                shall exclude liability, responsibilities,
                                or obligations that cannot lawfully be
                                excluded under applicable Philippine laws.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 16
                            ACCOUNT RESTRICTION, SUSPENSION,
                            AND TERMINATION
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                16. Account Restriction, Suspension,
                                and Termination
                            </h2>

                            <p>
                                Access to the system may be restricted,
                                suspended, or terminated when a user
                                engages in prohibited activities, violates
                                these Terms and Conditions, compromises
                                system security, or misuses administrative
                                privileges.
                            </p>

                            <p>
                                Such actions shall be carried out by
                                authorized personnel following appropriate
                                procedures and applicable legal requirements.
                            </p>

                            <p>
                                Account suspension or termination does
                                not automatically result in the permanent
                                deletion of associated reports,
                                administrative records, or personal
                                information.
                            </p>

                            <p>
                                Requests concerning account removal and
                                personal data deletion shall be evaluated
                                in accordance with applicable privacy
                                rights, legitimate retention requirements,
                                and established administrative procedures.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 17
                            INTELLECTUAL PROPERTY
                        ========================================= */}

                        <section className="terms-section">

                            <h2>17. Intellectual Property</h2>

                            <p>
                                The system's original source code,
                                interface design, documentation, branding,
                                and other original materials are subject
                                to applicable intellectual property
                                laws and the ownership arrangements
                                of their respective rights holders.
                            </p>

                            <p>
                                Users must not reproduce, distribute,
                                misrepresent, or commercially exploit
                                protected materials without the
                                necessary authorization.
                            </p>

                            <p>
                                Third-party software, libraries, icons,
                                mapping resources, and other external
                                materials remain subject to their
                                respective licenses and usage conditions.
                            </p>

                            <p>
                                Any formal transfer, licensing, adoption,
                                or deployment of the system by a barangay
                                or another institution shall be subject
                                to appropriate agreements with the
                                relevant rights holders.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 18
                            ACADEMIC TESTING AND EVALUATION
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                18. Academic Testing and Evaluation
                            </h2>

                            <p>
                                During its academic prototype stage,
                                Tugon't Agapay may be used for demonstrations,
                                functionality testing, system evaluation,
                                and educational purposes.
                            </p>

                            <p>
                                Test accounts, simulated incidents,
                                and fictional report information should
                                be used whenever reasonably practical.
                            </p>

                            <p>
                                Where actual personal information is
                                required for authorized testing or
                                evaluation, such information must be
                                handled lawfully and with appropriate
                                safeguards.
                            </p>

                            <p>
                                Users participating in academic testing
                                acknowledge that system features and
                                administrative processes may be subject
                                to modification.
                            </p>

                            <p>
                                The academic nature of the system does
                                not exempt its operators from applicable
                                data protection, confidentiality, and
                                security responsibilities.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 19
                            FORMAL ADOPTION AND DEPLOYMENT
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                19. Formal Adoption and Deployment
                            </h2>

                            <p>
                                Should Tugon't Agapay be formally adopted
                                by a barangay or relevant institution,
                                its operation shall be subject to the
                                policies, responsibilities, and
                                administrative procedures established
                                by the adopting authority.
                            </p>

                            <p>
                                Before formal deployment, the responsible
                                authority shall establish the appropriate:
                            </p>

                            <ul className="terms-list">

                                <li>
                                    <p>
                                        System ownership and operational
                                        responsibilities.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Authorized administrative personnel.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Official support and contact
                                        information.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Data privacy and security procedures.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Record retention and disposal policies.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        Report handling and emergency
                                        coordination procedures.
                                    </p>
                                </li>

                                <li>
                                    <p>
                                        User eligibility and access
                                        requirements.
                                    </p>
                                </li>

                            </ul>

                            <p>
                                These Terms and Conditions may be revised
                                to reflect the requirements of official
                                deployment.
                            </p>

                            <p>
                                No formal government affiliation,
                                endorsement, or operational responsibility
                                shall be assumed solely from the
                                development or demonstration of the
                                academic prototype.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 20
                            AMENDMENTS TO THE TERMS AND CONDITIONS
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                20. Amendments to the Terms and Conditions
                            </h2>

                            <p>
                                These Terms and Conditions may be updated
                                to reflect changes in system functionality,
                                administrative procedures, legal requirements,
                                privacy obligations, or formal deployment
                                arrangements.
                            </p>

                            <p>
                                Updated versions shall be made available
                                through the system or other appropriate
                                communication channels.
                            </p>

                            <p>
                                Where required by law or where material
                                changes affect users' rights and obligations,
                                appropriate notice shall be provided,
                                and renewed agreement shall be obtained
                                when necessary.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 21
                            GOVERNING LAW
                        ========================================= */}

                        <section className="terms-section">

                            <h2>21. Governing Law</h2>

                            <p>
                                These Terms and Conditions shall be
                                interpreted in accordance with the
                                applicable laws and regulations of
                                the Republic of the Philippines.
                            </p>

                            <p>
                                Nothing in these Terms and Conditions
                                shall restrict any legal rights,
                                remedies, or protections available
                                to users under applicable laws.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 22
                            CONTACT INFORMATION
                        ========================================= */}

                        <section className="terms-section">

                            <h2>22. Contact Information</h2>

                            <p>
                                During the academic prototype stage,
                                system-related concerns may be directed
                                to the designated development team
                                or authorized project representative
                                through the contact channels provided
                                during testing and evaluation.
                            </p>

                            <p>
                                Upon formal adoption and deployment,
                                official contact information shall be
                                established and made available by the
                                responsible barangay or institution.
                            </p>

                            <p>
                                Users may use these designated channels
                                to raise technical concerns, report
                                suspected misuse, request assistance,
                                or exercise applicable data privacy
                                rights.
                            </p>

                        </section>


                        {/* =========================================
                            SECTION 23
                            ACKNOWLEDGMENT AND AGREEMENT
                        ========================================= */}

                        <section className="terms-section">

                            <h2>
                                23. Acknowledgment and Agreement
                            </h2>

                            <p>
                                By registering an account or using
                                Tugon't Agapay, you acknowledge that
                                you have read and understood these
                                Terms and Conditions and agree to
                                comply with the responsibilities,
                                limitations, and acceptable use
                                requirements stated herein.
                            </p>

                            <p>
                                You further acknowledge that responsible
                                use of the system contributes to
                                effective community reporting,
                                administrative accountability,
                                public safety, and the protection
                                of individual rights.
                            </p>

                        </section>

                    </div>


                    
                    {/* =================================================
                        CARD FOOTER
                    ================================================= */}

                    <div className="terms-card-footer">

                        <Link
                            href="/register"
                            className="terms-return-button"
                        >

                            <FontAwesomeIcon icon={faArrowLeft} />

                            <p>Back to Registration</p>

                        </Link>

                    </div>

                </article>


                {/* =================================================
                    PAGE FOOTER
                ================================================= */}

               

            </div>

        </main>
    );
}
