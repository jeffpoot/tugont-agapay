"use client";

import ReviewSuccessDialog from
    "@/components/superadmin/ReviewDialog/ReviewSuccessDialog";

/* =========================================================
   RETURNED SUBMISSION SUCCESS MODAL
   ========================================================= */

export default function ReportRejectConfirmation({
    onClose
}) {
    return (
        <ReviewSuccessDialog
            result="returned"
            onClose={onClose}
        />
    );
}