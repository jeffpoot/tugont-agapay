/* ============================================================
   REPORT PRIORITY MANAGER
   ============================================================ */

export const PRIORITY = {
    URGENT: "urgent",
    ATTENTION_NEEDED: "attention_needed",
    NON_URGENT: "non_urgent"
};

/* ============================================================
   COMMUNITY COMPLAINT CATEGORIES
   ============================================================ */

export const complaintCategories = [
    "Infrastructure & Roads",
    "Environment & Sanitation",
    "Animals & Community Complaints",
    "Utilities & Public Service",
    "Accidents"
];

/* ============================================================
   DISASTER REPORT CATEGORIES
   ============================================================ */

export const disasterCategories = [
    "Flooding",
    "Fire Hazards",
    "Fallen Trees",
    "Earthquake",
    "Landslide",
    "Storm Damage"
];

/* ============================================================
   CATEGORY PRIORITY CLASSIFICATION
   ============================================================ */

export const priorityGroups = {

    [PRIORITY.URGENT]: [
        "Flooding",
        "Fire Hazards",
        "Earthquake",
        "Landslide",
        "Accidents"
    ],

    [PRIORITY.ATTENTION_NEEDED]: [
        "Infrastructure & Roads",
        "Utilities & Public Service",
        "Fallen Trees",
        "Storm Damage"
    ],

    [PRIORITY.NON_URGENT]: [
        "Environment & Sanitation",
        "Animals & Community Complaints"
    ]

};

/* ============================================================
   PRIORITY DISPLAY LABELS
   ============================================================ */

export const priorityLabels = {
    urgent: "Urgent",
    attention_needed: "Attention Needed",
    non_urgent: "Non-Urgent"
};

/* ============================================================
   PRIORITY COLORS
   ============================================================ */

export const priorityColors = {

    urgent: {
        text: "#D9444A",
        background: "#FDEAEA",
        border: "#D9444A"
    },

    attention_needed: {
        text: "#D98A1F",
        background: "#FFF4E0",
        border: "#D98A1F"
    },

    non_urgent: {
        text: "#32845B",
        background: "#E5F6EC",
        border: "#32845B"
    }

};

/* ============================================================
   NORMALIZE CATEGORY
   ============================================================ */

function normalizeCategory(category) {
    return String(category || "")
        .trim()
        .toLowerCase();
}

/* ============================================================
   GET AUTOMATIC PRIORITY
   ============================================================ */

export function getReportPriority(category) {

    const normalizedCategory = normalizeCategory(category);

    if (!normalizedCategory) return null;

    for (const [priority, categories] of Object.entries(
        priorityGroups
    )) {

        const exists = categories.some(
            item =>
                normalizeCategory(item) === normalizedCategory
        );

        if (exists) {
            return priority;
        }

    }

    // Unknown categories must be reviewed instead of
    // silently receiving a non-urgent priority.
    return null;

}

/* ============================================================
   GET PRIORITY LABEL
   ============================================================ */

export function getPriorityLabel(priority) {
    return priorityLabels[priority] || "Not determined";
}

/* ============================================================
   GET PRIORITY COLORS
   ============================================================ */

export function getPriorityColors(priority) {
    return priorityColors[priority] || null;
}

/* ============================================================
   GET CATEGORIES BASED ON REPORT TYPE
   ============================================================ */

export function getReportCategories(reportType) {

    switch (reportType) {

        case "community_complaint":
            return complaintCategories;

        case "disaster_report":
            return disasterCategories;

        default:
            return [];

    }

}

/* ============================================================
   GET CATEGORIES BASED ON PRIORITY
   ============================================================ */

export function getCategoriesByPriority(priority) {
    return [...(priorityGroups[priority] || [])];
}