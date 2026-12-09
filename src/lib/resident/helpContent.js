/* =========================================================
   RESIDENT REPORT STATUS GUIDE
   ========================================================= */

export const reportStatuses = [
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
            "A barangay official has accepted or been assigned to your report. The case is being processed or is awaiting final approval."
    },
    {
        name: "Resolved",
        className: "resolved",
        description:
            "The reported concern has been addressed, and its resolution has received final approval from the Super Admin."
    },
    {
        name: "Rejected",
        className: "rejected",
        description:
            "The report has been deemed unsuitable for action, and its rejection has received final approval from the Super Admin. Check your report details for further information."
    }
];

/* =========================================================
   REPORTING INSTRUCTIONS
   ========================================================= */

export const reportingSteps = [
    "Complete your Proof of Residency verification",
    "Choose a report type",
    "Enter the required information",
    "Provide the incident location",
    "Attach supporting photos when available",
    "Review your report and provide consent",
    "Submit your report",
    "Track your report through Report History"
];

/* =========================================================
   FREQUENTLY ASKED QUESTIONS
   ========================================================= */

export const residentFAQs = [
    {
        id: "faq-1",
        question: "How to file a report?",
        answer:
            "Before filing a report, submit your Proof of Residency through User Settings and wait for verification. Once verified, go to the New section and choose between Community Complaint and Disaster Report. Complete the required information, provide the incident address or select a location on the map, and attach supporting photos when available. Review your information, agree to the consent declaration, and submit your report. Supporting photos are optional."
    },
    {
        id: "faq-2",
        question: "How to check report status?",
        answer:
            "Go to Report History to view your submitted reports and their current statuses. Use the search and filter options to locate a particular report. Select View Details to see its information and assigned barangay official, when available. You can also check the notification bell for updates about assignments, resolutions, rejections, and Proof of Residency verification."
    },
    {
        id: "faq-3",
        question: "How to edit my report?",
        answer:
            "Open Report History and select View Details on the report you want to edit. Reports can only be edited while they are pending and have no active barangay official assignment. Update the necessary information and select Save Changes. Once the report has been accepted or assigned for processing, editing will no longer be available."
    },
    {
        id: "faq-4",
        question: "How to cancel my report?",
        answer:
            "Locate your pending report on the Home or Report History page. Select Cancel Report, if available, and confirm your decision. Cancelling a report archives it and removes it from your active report list rather than permanently deleting its database record. Reports that are already being processed or have been finalized cannot be cancelled."
    },
    {
        id: "faq-5",
        question: "How to change my password?",
        answer:
            "Go to User Settings and select Change Password under Security and Privacy. Enter your current password, create a new password that meets the displayed requirements, and confirm it. Complete any additional identity verification requested by the system. Never share your password or verification codes with anyone."
    },
    {
        id: "faq-6",
        question: "How to update my profile information?",
        answer:
            "Go to User Settings to update your available account information, including your full name, email address, phone number, and address. Select Save Changes when finished. Changing your email may require confirmation. To update your profile photo, select Edit Profile Photo and upload a supported image."
    },
    {
        id: "faq-7",
        question: "What are the report status meanings?",
        answer:
            "Each report has a status that indicates its current progress. Reports remain In Progress while a proposed resolution or rejection is awaiting final approval.",
        statuses: reportStatuses
    },
    {
        id: "faq-8",
        question: "Who can access this system?",
        answer:
            "Tugon't Agapay is designed for residents and authorized barangay personnel. Public registration is available only to residents. Admin and Super Admin accounts are provisioned separately for authorized personnel. Residents must complete Proof of Residency verification before submitting reports. Access to system features is determined by the authenticated user's assigned role."
    },
    {
        id: "faq-9",
        question: "How to verify my Proof of Residency?",
        answer:
            "Go to User Settings and locate the Residency Verification section. Upload one clear image of your Proof of Residency in JPG, PNG, or WebP format, with a maximum file size of 5 MB. Submit it for review and wait for the verification result. If your ID is rejected, review the rejection reason and submit a replacement. Report submission becomes available once your ID is verified."
    },
    {
        id: "faq-10",
        question: "How to enable two-factor authentication?",
        answer:
            "Go to User Settings and select Two-Factor Authentication under Security and Privacy. Follow the setup instructions to connect an authenticator application, scan the generated QR code or enter the manual setup key, and provide the six-digit verification code. Keep your authenticator setup key and verification codes private."
    },
    {
        id: "faq-11",
        question: "What should I do during an emergency?",
        answer:
            "If there is an immediate threat to life, safety, or property, contact the appropriate emergency response service immediately. Dial 911 for emergency assistance. Tugon't Agapay is a community reporting and case management platform and should not be used as a replacement for emergency response services."
    }
];

/* =========================================================
   BARANGAY SUPPORT INFORMATION
   ========================================================= */

/*
 * Replace these values with confirmed information from
 * the barangay before deploying the system.
 *
 * Do not publish fictional phone numbers or addresses.
 */

export const supportInformation = {
    email: null,
    phone: null,
    hours: null,
    address: null
};

/* =========================================================
   PHILIPPINE EMERGENCY HOTLINES
   ========================================================= */

export const emergencyHotlines = [
    {
        name: "National Emergency Hotline",
        number: "911",
        href: "tel:911"
    },
    {
        name: "Philippine Red Cross",
        number: "143",
        href: "tel:143"
    },
    {
        name: "National Disaster Risk Reduction and Management Council",
        number: "(02) 8911-1406",
        href: "tel:+63289111406"
    },
    {
        name: "National Disaster Risk Reduction and Management Council — Alternative Hotline",
        number: "(02) 8912-2665",
        href: "tel:+63289122665"
    }
];