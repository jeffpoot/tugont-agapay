"use client";

import ReviewSuccessDialog from
    "@/components/superadmin/ReviewDialog/ReviewSuccessDialog";

/* =========================================================
   APPROVED SUBMISSION SUCCESS MODAL
   ========================================================= */

export default function ReportResolvedConfirmation({
    finalStatus,
    onClose
}) {
    const isValidStatus =
        finalStatus === "resolved" ||
        finalStatus === "rejected";

    if (!isValidStatus) return null;

    return (
        <ReviewSuccessDialog
            result={finalStatus}
            onClose={onClose}
        />
    );
}