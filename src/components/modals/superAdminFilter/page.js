"use client";

import { useEffect, useRef } from "react";
import "@/app/style/super_admin.css";

export const DEFAULT_FILTERS = {
    sort: "newest",
    type: "",
    status: "",
    priority: ""
};

const groups = [
    { key: "sort", label: "SORT", options: [
        ["newest", "Newest"], ["az", "A-Z Listing"], ["za", "Z-A"], ["oldest", "Oldest"]
    ] },
    { key: "type", label: "TYPE", options: [
        ["community_complaint", "Complaint"], ["disaster_report", "Disaster"]
    ] },
    { key: "status", label: "STATUS", options: [
        ["pending", "Pending"], ["in_progress", "In Progress"], ["resolved", "Resolved"], ["rejected", "Rejected"]
    ] },
    { key: "priority", label: "PRIORITY", options: [
        ["urgent", "Urgent"], ["attention_needed", "Attention Needed"], ["non_urgent", "Non-Urgent"]
    ] }
];

export default function SuperAdminFilter({
    isOpen, draftFilters, setDraftFilters, onApply, onReset, onClose
}) {
    const popupRef = useRef(null);
    const closeRef = useRef(onClose);
    useEffect(() => { closeRef.current = onClose; }, [onClose]);

    useEffect(() => {
        if (!isOpen) return;
        function handleOutside(event) {
            const popup = popupRef.current;
            if (popup && !popup.parentElement.contains(event.target)) {
                closeRef.current?.();
            }
        }
        function handleKey(event) {
            if (event.key === "Escape") closeRef.current?.();
        }
        document.addEventListener("pointerdown", handleOutside);
        document.addEventListener("keydown", handleKey);
        return () => {
            document.removeEventListener("pointerdown", handleOutside);
            document.removeEventListener("keydown", handleKey);
        };
    }, [isOpen]);

    if (!isOpen) return null;

    function selectOption(key, value) {
        setDraftFilters(previous => ({
            ...previous,
            [key]: key !== "sort" && previous[key] === value ? "" : value
        }));
    }

    return (
        <section ref={popupRef} className="superadmin-filter-popup" aria-label="Report filters">
            <h2>Filters</h2>
            {groups.map(group => (
                <div className="superadmin-filter-group" key={group.key} role="group" aria-label={group.label}>
                    <h3>{group.label}</h3>
                    <div className="superadmin-filter-options">
                        {group.options.map(([value, label]) => (
                            <button type="button" key={value}
                                className={`superadmin-filter-option${draftFilters[group.key] === value ? " is-selected" : ""}`}
                                aria-pressed={draftFilters[group.key] === value}
                                onClick={() => selectOption(group.key, value)}>
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
            ))}
            <div className="superadmin-filter-actions">
                <button type="button" className="superadmin-filter-reset" onClick={onReset}>Reset</button>
                <button type="button" className="superadmin-filter-apply" onClick={onApply}>Apply Filters</button>
            </div>
        </section>
    );
}
