"use client";

import {
    useEffect,
    useId,
    useRef,
    useState
} from "react";

import "@/app/style/resident.css";

/* =========================================================
   FILTER CONFIGURATION
   ========================================================= */

const SORT_OPTIONS = [
    "Newest",
    "Oldest",
    "A-Z"
];

const TYPE_OPTIONS = [
    "Complaint",
    "Disaster"
];

const STATUS_OPTIONS = [
    "Pending",
    "In Progress",
    "Rejected",
    "Resolved"
];

function getDefaultFilters() {
    return {
        sort: "Newest",
        type: [],
        status: []
    };
}

function cloneFilters(filters) {
    return {
        sort: filters.sort,
        type: [...filters.type],
        status: [...filters.status]
    };
}

/* =========================================================
   RESIDENT FILTER COMPONENT
   ========================================================= */

export default function ResidentFilter({
    onApplyFilters
}) {
    const [isOpen, setIsOpen] = useState(false);

    const [appliedFilters, setAppliedFilters] =
        useState(getDefaultFilters);

    const [draftFilters, setDraftFilters] =
        useState(getDefaultFilters);

    const filterRef = useRef(null);
    const triggerRef = useRef(null);

    const popupId = useId();
    const titleId = useId();

    /* =====================================================
       OPEN AND CLOSE POPUP
       ===================================================== */

    function handleToggle() {
        if (isOpen) {
            setIsOpen(false);
            return;
        }

        setDraftFilters(
            cloneFilters(appliedFilters)
        );

        setIsOpen(true);
    }

    /* =====================================================
       OUTSIDE CLICK AND KEYBOARD DISMISSAL
       ===================================================== */

    useEffect(() => {
        if (!isOpen) return;

        function handleOutsideClick(event) {
            if (
                filterRef.current &&
                !filterRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        }

        function handleEscape(event) {
            if (event.key !== "Escape") return;

            event.preventDefault();
            event.stopPropagation();

            setIsOpen(false);

            triggerRef.current?.focus({
                preventScroll: true
            });
        }

        document.addEventListener(
            "pointerdown",
            handleOutsideClick
        );

        document.addEventListener(
            "keydown",
            handleEscape,
            true
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleEscape,
                true
            );
        };

    }, [isOpen]);

    /* =====================================================
       FILTER SELECTION
       ===================================================== */

    function handleSort(value) {
        setDraftFilters(previous => ({
            ...previous,
            sort: value
        }));
    }

    function toggleSelection(category, value) {
        setDraftFilters(previous => ({
            ...previous,

            [category]:
                previous[category][0] === value
                    ? []
                    : [value]
        }));
    }

    /* =====================================================
       RESET AND APPLY FILTERS
       ===================================================== */

    function handleReset() {
        setDraftFilters(getDefaultFilters());
    }

    function handleApply() {
        const nextFilters =
            cloneFilters(draftFilters);

        setAppliedFilters(nextFilters);

        onApplyFilters?.(
            cloneFilters(nextFilters)
        );

        setIsOpen(false);

        triggerRef.current?.focus({
            preventScroll: true
        });
    }

    /* =====================================================
       COMPONENT INTERFACE
       ===================================================== */

    return (
        <div
            className="resident-filter-wrapper"
            ref={filterRef}
        >

            {/* FILTER TRIGGER */}

            <button
                ref={triggerRef}
                type="button"
                className="recent-filter-bttn"
                aria-expanded={isOpen}
                aria-controls={
                    isOpen ? popupId : undefined
                }
                onClick={handleToggle}
            >
                Filters
            </button>

            {/* FILTER POPUP */}

            {isOpen && (

                <div
                    id={popupId}
                    className="resident-filter-popup"
                    role="region"
                    aria-labelledby={titleId}
                >

                    <h2 id={titleId}>
                        Filters
                    </h2>

                    {/* SORT OPTIONS */}

                    <div className="filter-section">

                        <p className="filter-label">
                            SORT
                        </p>

                        <div
                            className="filter-options"
                            role="group"
                            aria-label="Sort reports"
                        >

                            {SORT_OPTIONS.map(value => {
                                const selected =
                                    draftFilters.sort === value;

                                return (
                                    <button
                                        key={value}
                                        type="button"
                                        className={
                                            `filter-option ${
                                                selected
                                                    ? "selected"
                                                    : ""
                                            }`
                                        }
                                        aria-pressed={selected}
                                        onClick={() =>
                                            handleSort(value)
                                        }
                                    >
                                        {value}
                                    </button>
                                );
                            })}

                        </div>

                    </div>

                    {/* REPORT TYPE OPTIONS */}

                    <div className="filter-section">

                        <p className="filter-label">
                            TYPE
                        </p>

                        <div
                            className="filter-options"
                            role="group"
                            aria-label="Report type"
                        >

                            {TYPE_OPTIONS.map(value => {
                                const selected =
                                    draftFilters.type.includes(value);

                                return (
                                    <button
                                        key={value}
                                        type="button"
                                        className={
                                            `filter-option ${
                                                selected
                                                    ? "selected"
                                                    : ""
                                            }`
                                        }
                                        aria-pressed={selected}
                                        onClick={() =>
                                            toggleSelection(
                                                "type",
                                                value
                                            )
                                        }
                                    >
                                        {value}
                                    </button>
                                );
                            })}

                        </div>

                    </div>

                    {/* REPORT STATUS OPTIONS */}

                    <div className="filter-section">

                        <p className="filter-label">
                            STATUS
                        </p>

                        <div
                            className="filter-options"
                            role="group"
                            aria-label="Report status"
                        >

                            {STATUS_OPTIONS.map(value => {
                                const selected =
                                    draftFilters.status.includes(value);

                                return (
                                    <button
                                        key={value}
                                        type="button"
                                        className={
                                            `filter-option ${
                                                selected
                                                    ? "selected"
                                                    : ""
                                            }`
                                        }
                                        aria-pressed={selected}
                                        onClick={() =>
                                            toggleSelection(
                                                "status",
                                                value
                                            )
                                        }
                                    >
                                        {value}
                                    </button>
                                );
                            })}

                        </div>

                    </div>

                    {/* FILTER ACTIONS */}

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