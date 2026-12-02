"use client";

import {
    DecisionSubmissionForm
} from "@/components/modals/Admin/CaseActionDialogs/CaseActionDialogs";

export default function RejectionRequest({
    isOpen,
    onClose,
    onSubmit,
    loading = false
}) {
    if (!isOpen) return null;

    return (
        <DecisionSubmissionForm
            mode="rejection"
            onClose={onClose}
            onSubmit={onSubmit}
            loading={loading}
        />
    );
}