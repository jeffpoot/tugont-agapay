"use client";

import { useEffect, useId, useRef, useState } from "react";

export const DEFAULT_RECORD_FILTERS = { sort: "Newest", status: "" };
export const DEFAULT_PROFILE_FILTERS = {
    ...DEFAULT_RECORD_FILTERS, type: "", priority: ""
};

const sortOptions = [
    { label: "Newest", value: "Newest" },
    { label: "Oldest", value: "Oldest" },
    { label: "A-Z", value: "A-Z" }
];
const statusOptions = [
    { label: "Pending", value: "pending" },
    { label: "In Progress", value: "in_progress" },
    { label: "Rejected", value: "rejected" },
    { label: "Resolved", value: "resolved" }
];
const typeOptions = [
    { label: "Complaint", value: "community_complaint" },
    { label: "Disaster", value: "disaster_report" }
];
const priorityOptions = [
    { label: "Urgent", value: "urgent" },
    { label: "Attention Needed", value: "attention_needed" },
    { label: "Non-Urgent", value: "non_urgent" }
];

export default function RecordsAdminFilter({
    isOpen, onClose, onApply,
    filters = DEFAULT_RECORD_FILTERS,
    anchorRef,
    profileMode = false
}) {
    const modalRef = useRef(null);
    const titleId = useId();
    const defaults = profileMode ? DEFAULT_PROFILE_FILTERS : DEFAULT_RECORD_FILTERS;
    const [draftFilters, setDraftFilters] = useState({ ...defaults, ...filters });

    useEffect(() => {
        if (isOpen) setDraftFilters({
            sort: filters.sort || "Newest",
            status: filters.status || "",
            ...(profileMode ? { type: filters.type || "", priority: filters.priority || "" } : {})
        });
    }, [isOpen, filters, profileMode]);

    useEffect(() => {
        if (!isOpen) return;
        function handleOutsideClick(event) {
            if (!modalRef.current?.contains(event.target) &&
                !anchorRef?.current?.contains(event.target)) onClose?.();
        }
        function handleEscape(event) {
            if (event.key === "Escape") {
                event.stopPropagation();
                onClose?.();
                anchorRef?.current?.focus();
            }
        }
        document.addEventListener("pointerdown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("pointerdown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [isOpen, onClose, anchorRef]);

    function selectOption(key, value) {
        setDraftFilters(previous => ({
            ...previous,
            [key]: key !== "sort" && previous[key] === value ? "" : value
        }));
    }
    function handleReset() { setDraftFilters({ ...defaults }); }
    function handleApply() {
        onApply?.({ ...draftFilters });
        onClose?.();
        anchorRef?.current?.focus();
    }
    function renderSection(key, label, options) {
        return (
            <div className="RecordsAdminFilter-section" key={key}>
                <h3>{label}</h3>
                <div className="RecordsAdminFilter-options">
                    {options.map(option => {
                        const selected = draftFilters[key] === option.value;
                        return (
                            <button key={option.value} type="button"
                                className={`RecordsAdminFilter-option ${selected ? "selected" : ""}`}
                                aria-pressed={selected}
                                onClick={() => selectOption(key, option.value)}>
                                {option.label}
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    }
    if (!isOpen) return null;
    return (
        <div ref={modalRef}
            className={`RecordsAdminFilter-modal${profileMode ? " RecordsAdminFilter-profile" : ""}`}
            role="dialog" aria-modal="false" aria-labelledby={titleId}>
            <h2 id={titleId} className="RecordsAdminFilter-title">Filters</h2>
            {renderSection("sort", "SORT", sortOptions)}
            {renderSection("status", "STATUS", statusOptions)}
            {profileMode && renderSection("type", "TYPE", typeOptions)}
            {profileMode && renderSection("priority", "PRIORITY", priorityOptions)}
            <div className="RecordsAdminFilter-footer">
                <button type="button" className="RecordsAdminFilter-reset" onClick={handleReset}>Reset</button>
                <button type="button" className="RecordsAdminFilter-apply" onClick={handleApply}>Apply Filters</button>
            </div>
        </div>
    );
}
