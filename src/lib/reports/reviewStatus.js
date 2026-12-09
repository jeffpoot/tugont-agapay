/* =========================================================
   SUPER ADMIN REPORT REVIEW STATUS
   ========================================================= */

const BATCH_SIZE = 100;


/* =========================================================
   FETCH REPORT-RELATED RECORDS
   ========================================================= */

async function fetchRelatedRecords(
    supabase,
    table,
    columns,
    reportIds,
    activeOnly = false
) {
    const records = [];

    for (
        let index = 0;
        index < reportIds.length;
        index += BATCH_SIZE
    ) {
        const batch = reportIds.slice(
            index,
            index + BATCH_SIZE
        );

        let offset = 0;

        while (true) {
            let query = supabase
                .from(table)
                .select(columns)
                .in("report_id", batch)
                .order("id", {
                    ascending: true
                })
                .range(offset, offset + 99);

            if (activeOnly) {
                query = query.is(
                    "unassigned_at",
                    null
                );
            }

            const { data, error } = await query;

            if (error) {
                throw error;
            }

            const page = data || [];

            records.push(...page);

            if (page.length < 100) {
                break;
            }

            offset += page.length;
        }
    }

    return records;
}


/* =========================================================
   DATE COMPARISON
   ========================================================= */

function getTimestamp(value) {
    if (!value) return -Infinity;

    const timestamp = new Date(value).getTime();

    return Number.isFinite(timestamp)
        ? timestamp
        : -Infinity;
}


/* =========================================================
   FIND CURRENT OFFICIAL ASSIGNMENTS
   ========================================================= */

function buildAssignmentMap(assignments) {
    const assignmentMap = new Map();

    for (const assignment of assignments) {
        const previous = assignmentMap.get(
            assignment.report_id
        );

        if (
            !previous ||
            getTimestamp(assignment.assigned_at) >
                getTimestamp(previous.assigned_at) ||
            (
                getTimestamp(assignment.assigned_at) ===
                    getTimestamp(previous.assigned_at) &&
                String(assignment.id) > String(previous.id)
            )
        ) {
            assignmentMap.set(
                assignment.report_id,
                assignment
            );
        }
    }

    return assignmentMap;
}


/* =========================================================
   IDENTIFY VALID LATEST SUBMISSION
   ========================================================= */

function addSubmission(
    submissionMap,
    assignmentMap,
    submission
) {
    const assignment = assignmentMap.get(
        submission.report_id
    );

    if (!assignment) return;

    if (
        submission.official_id !==
        assignment.official_id
    ) {
        return;
    }

    const submittedAt = getTimestamp(
        submission.submission_date
    );

    const assignedAt = getTimestamp(
        assignment.assigned_at
    );

    if (
        !Number.isFinite(submittedAt) ||
        !Number.isFinite(assignedAt) ||
        submittedAt < assignedAt
    ) {
        return;
    }

    const previous = submissionMap.get(
        submission.report_id
    );

    if (!previous) {
        submissionMap.set(
            submission.report_id,
            submission
        );

        return;
    }

    const previousDate = getTimestamp(
        previous.submission_date
    );

    const isNewer = submittedAt > previousDate;

    const sameDate = submittedAt === previousDate;

    const preferResolution =
        sameDate &&
        submission.submission_type === "resolution" &&
        previous.submission_type !== "resolution";

    const sameTypeNewerId =
        sameDate &&
        submission.submission_type ===
            previous.submission_type &&
        String(submission.id) > String(previous.id);

    if (
        isNewer ||
        preferResolution ||
        sameTypeNewerId
    ) {
        submissionMap.set(
            submission.report_id,
            submission
        );
    }
}


/* =========================================================
   ENRICH REPORTS WITH REVIEW STATUS
   ========================================================= */

export async function attachReportReviewStatus(
    supabase,
    reports = []
) {
    const activeReportIds = reports
        .filter(report =>
            report.status === "in_progress" &&
            !report.archived_at
        )
        .map(report => report.id);

    if (activeReportIds.length === 0) {
        return reports.map(report => ({
            ...report,
            review_status: null
        }));
    }

    const [
        assignments,
        resolutions,
        rejections
    ] = await Promise.all([

        fetchRelatedRecords(
            supabase,
            "report_assignments",
            `
                id,
                report_id,
                official_id,
                assigned_at,
                unassigned_at
            `,
            activeReportIds,
            true
        ),

        fetchRelatedRecords(
            supabase,
            "report_resolutions",
            `
                id,
                report_id,
                submitted_by,
                submitted_at,
                approval_status
            `,
            activeReportIds
        ),

        fetchRelatedRecords(
            supabase,
            "report_rejections",
            `
                id,
                report_id,
                rejected_by,
                rejected_at,
                approval_status
            `,
            activeReportIds
        )

    ]);

    const assignmentMap =
        buildAssignmentMap(assignments);

    const submissionMap = new Map();


    /* Resolution Submissions */

    for (const resolution of resolutions) {
        addSubmission(
            submissionMap,
            assignmentMap,
            {
                ...resolution,

                official_id:
                    resolution.submitted_by,

                submission_date:
                    resolution.submitted_at,

                submission_type:
                    "resolution"
            }
        );
    }


    /* Rejection Submissions */

    for (const rejection of rejections) {
        addSubmission(
            submissionMap,
            assignmentMap,
            {
                ...rejection,

                official_id:
                    rejection.rejected_by,

                submission_date:
                    rejection.rejected_at,

                submission_type:
                    "rejection"
            }
        );
    }


    /* Attach Review Information */

    return reports.map(report => {

        if (report.status !== "in_progress") {
            return {
                ...report,
                review_status: null
            };
        }

        const submission = submissionMap.get(
            report.id
        );

        const approvalStatus =
            submission?.approval_status || null;

        const reviewStatus =
            approvalStatus === "pending"
                ? "pending"
                : ["rejected", "returned"].includes(approvalStatus)
                    ? "returned"
                    : null;

        return {
            ...report,

            review_status: reviewStatus,

            review_submission_type:
                submission?.submission_type || null,

            review_submission_id:
                submission?.id || null,

            review_submitted_at:
                submission?.submission_date || null
        };
    });
}