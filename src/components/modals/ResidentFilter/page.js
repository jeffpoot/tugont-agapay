
"use client";

import { useState, useEffect, useRef } from "react";
import "@/app/style/resident.css";

export default function ResidentFilter({ onApplyFilters }) {
    const [isOpen, setIsOpen] = useState(false);
    const filterRef = useRef(null);

    const defaultFilters = {
        sort: "Newest",
        type: [],
        status: [],
    };

    const [filters, setFilters] = useState(defaultFilters);

    // Close popup when clicking outside
    useEffect(() => {
        function handleClickOutside(event) {
            if (
                filterRef.current &&
                !filterRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    // Allow only one selection per category
    const toggleSelection = (category, value) => {
        setFilters((prev) => ({
            ...prev,
            [category]: prev[category][0] === value ? [] : [value],
        }));
    };

    // Select sorting option
    const handleSort = (value) => {
        setFilters((prev) => ({
            ...prev,
            sort: value,
        }));
    };

    // Reset filters
    const handleReset = () => {
        setFilters({ ...defaultFilters });
    };

    // Apply filters
    const handleApply = () => {
        onApplyFilters?.(filters);
        setIsOpen(false);
    };

    // Reusable filter button
    const FilterOption = ({ category, value }) => {
        const selected = filters[category][0] === value;

        return (
            <button
                type="button"
                className={`filter-option ${selected ? "selected" : ""}`}
                onClick={() => toggleSelection(category, value)}
            >
                {value}
            </button>
        );
    };

    // Reusable sort button
    const SortOption = ({ value }) => {
        const selected = filters.sort === value;

        return (
            <button
                type="button"
                className={`filter-option ${selected ? "selected" : ""}`}
                onClick={() => handleSort(value)}
            >
                {value}
            </button>
        );
    };

    return (
        <div className="resident-filter-wrapper" ref={filterRef}>

            {/* Filter Trigger */}
            <button
                type="button"
                className="recent-filter-bttn"
                onClick={() => setIsOpen((prev) => !prev)}
            >
                Filters
            </button>

            {/* Filter Popup */}
            {isOpen && (
                <div className="resident-filter-popup">

                    <h2>Filters</h2>

                    {/* SORT */}
                    <div className="filter-section">
                        <p className="filter-label">SORT</p>

                        <div className="filter-options">
                            <SortOption value="Newest" />
                            <SortOption value="Oldest" />
                            <SortOption value="A-Z" />
                        </div>
                    </div>

                    {/* TYPE */}
                    <div className="filter-section">
                        <p className="filter-label">TYPE</p>

                        <div className="filter-options">
                            <FilterOption category="type" value="Complaint" />
                            <FilterOption category="type" value="Disaster" />
                        </div>
                    </div>

                    {/* STATUS */}
                    <div className="filter-section">
                        <p className="filter-label">STATUS</p>

                        <div className="filter-options">
                            <FilterOption category="status" value="Pending" />
                            <FilterOption category="status" value="In Progress" />
                            <FilterOption category="status" value="Rejected" />
                            <FilterOption category="status" value="Resolved" />
                        </div>
                    </div>

                    {/* ACTION BUTTONS */}
                    <div className="filter-actions">
                        <button
                            type="button"
                            className="filter-reset-button"
                            onClick={handleReset}
                        >
                            Reset
                        </button>

                        <button
                            type="button"
                            className="filter-apply-button"
                            onClick={handleApply}
                        >
                            Apply Filters
                        </button>
                    </div>

                </div>
            )}

        </div>
    );
}
