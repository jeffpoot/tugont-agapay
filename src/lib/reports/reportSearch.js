const TIME_ZONE = "Asia/Manila";

/* =========================================================
   REPORT REFERENCE
   ========================================================= */

export function getReportReference(report) {
    return (
        report?.report_reference ||
        String(report?.report_number ?? "Not assigned")
    );
}


/* =========================================================
   SEARCHABLE DATE VALUES
   ========================================================= */

export function getReportDateSearchValues(value) {
    if (!value) return [];

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return [];
    }

    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(date);

    const year = parts.find(
        part => part.type === "year"
    ).value;

    const month = parts.find(
        part => part.type === "month"
    ).value;

    const day = parts.find(
        part => part.type === "day"
    ).value;

    const monthName = date.toLocaleDateString("en-US", {
        timeZone: TIME_ZONE,
        month: "long"
    });

    const shortMonth = date.toLocaleDateString("en-US", {
        timeZone: TIME_ZONE,
        month: "short"
    });

    return [
        `${month}/${day}/${year}`,
        `${Number(month)}/${Number(day)}/${year}`,
        `${month}/${day}`,
        `${Number(month)}/${Number(day)}`,
        `${month}/${year}`,
        `${Number(month)}/${year}`,
        `${year}-${month}-${day}`,
        `${year}-${month}`,
        `${monthName} ${Number(day)}, ${year}`,
        `${shortMonth} ${Number(day)}, ${year}`,
        `${monthName} ${year}`,
        year
    ];
}


/* =========================================================
   CURRENT MONTH INFORMATION
   ========================================================= */

export function getCurrentReportMonth(now = new Date()) {
    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: TIME_ZONE,
        year: "numeric",
        month: "2-digit"
    }).formatToParts(now);

    const year = parts.find(
        part => part.type === "year"
    ).value;

    const month = parts.find(
        part => part.type === "month"
    ).value;

    const monthName = now.toLocaleDateString("en-US", {
        timeZone: TIME_ZONE,
        month: "long"
    });

    return {
        year,
        month,
        monthName,
        key: `${year}-${month}`,
        label: `${monthName} ${year}`
    };
}


/* =========================================================
   MONTHLY REPORT MATCHING
   ========================================================= */

export function isReportInMonth(
    value,
    monthKey = getCurrentReportMonth().key
) {
    if (!value) return false;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return false;
    }

    return getCurrentReportMonth(date).key === monthKey;
}


/* =========================================================
   SEARCH NORMALIZATION
   ========================================================= */

export function normalizeReportSearch(value) {
    return String(value ?? "")
        .toLowerCase()
        .trim()
        .replace(/\s+/g, " ");
}


/* =========================================================
   UNIVERSAL REPORT SEARCH
   ========================================================= */

export function matchesReportSearch(
    report,
    search,
    additionalValues = []
) {
    const term = normalizeReportSearch(search);

    if (!term) return true;

    const reportType =
        report.report_type === "community_complaint"
            ? "Community Complaint"
            : report.report_type === "disaster_report"
                ? "Disaster Report"
                : report.report_type;

    const values = [
        report.report_reference,
        report.report_reference
            ? `#${report.report_reference}`
            : "",
        report.report_number,
        report.title,
        report.description,
        report.category,
        report.location,
        reportType,
        report.report_type,
        report.status,
        report.status?.replace(/_/g, " "),
        ...getReportDateSearchValues(report.created_at),
        ...additionalValues
    ];

    return values.some(value =>
        normalizeReportSearch(value).includes(term)
    );
}