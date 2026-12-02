"use client";

import {
    DecisionSubmissionForm
} from "@/components/modals/Admin/CaseActionDialogs/CaseActionDialogs";

export default function ResolveSubmissionModal({
    isOpen,
    onClose,
    onSubmit,
    loading = false
}) {
    if (!isOpen) return null;

    return (
        <DecisionSubmissionForm
            mode="resolution"
            onClose={onClose}
            onSubmit={onSubmit}
            loading={loading}
        />
    );
}