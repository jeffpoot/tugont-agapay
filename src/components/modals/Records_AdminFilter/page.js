"use client";

import {
    useEffect,
    useId,
    useRef,
    useState
} from "react";

/* =========================================================
   DEFAULT FILTER CONFIGURATION
   ========================================================= */

export const DEFAULT_RECORD_FILTERS = {
    sort: "Newest",
    status: ""
};

export const DEFAULT_PROFILE_FILTERS = {
    ...DEFAULT_RECORD_FILTERS,
    type: "",
    priority: ""
};

/* =========================================================
   FILTER OPTIONS
   ========================================================= */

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
    {
        label: "Complaint",
        value: "community_complaint"
    },
    {
        label: "Disaster",
        value: "disaster_report"
    }
];

const priorityOptions = [
    {
        label: "Urgent",
        value: "urgent"
    },
    {
        label: "Attention Needed",
        value: "attention_needed"
    },
    {
        label: "Non-Urgent",
        value: "non_urgent"
    }
];

/* =========================================================
   FILTER VALIDATION
   ========================================================= */

function validateOption(
    value,
    options,
    fallback = ""
) {
    return options.some(
        option => option.value === value
    )
        ? value
        : fallback;
}

function normalizeFilters(
    filters,
    profileMode
) {
    const result = {
        sort: validateOption(
            filters?.sort,
            sortOptions,
            "Newest"
        ),

        status: validateOption(
            filters?.status,
            statusOptions
        )
    };

    if (profileMode) {
        result.type = validateOption(
            filters?.type,
            typeOptions
        );

        result.priority = validateOption(
            filters?.priority,
            priorityOptions
        );
    }

    return result;
}

/* =========================================================
   RECORDS ADMIN FILTER
   ========================================================= */

export default function RecordsAdminFilter({
    isOpen = false,
    onClose,
    onApply,
    filters = DEFAULT_RECORD_FILTERS,
    anchorRef,
    profileMode = false
}) {
    const modalRef = useRef(null);
    const closeRef = useRef(onClose);

    const titleId = useId();

    closeRef.current = onClose;

    const defaults = profileMode
        ? DEFAULT_PROFILE_FILTERS
        : DEFAULT_RECORD_FILTERS;

    const [draftFilters, setDraftFilters] =
        useState(() =>
            normalizeFilters(
                filters,
                profileMode
            )
        );

    const appliedSort = filters?.sort;
    const appliedStatus = filters?.status;
    const appliedType = filters?.type;
    const appliedPriority = filters?.priority;

    /* =====================================================
       LOAD CURRENTLY APPLIED FILTERS
       ===================================================== */

    useEffect(() => {
        if (!isOpen) return;

        setDraftFilters(
            normalizeFilters(
                {
                    sort: appliedSort,
                    status: appliedStatus,
                    type: appliedType,
                    priority: appliedPriority
                },
                profileMode
            )
        );

    }, [
        isOpen,
        profileMode,
        appliedSort,
        appliedStatus,
        appliedType,
        appliedPriority
    ]);

    /* =====================================================
       INITIAL FOCUS
       ===================================================== */

    useEffect(() => {
        if (!isOpen) return;

        const selectedSort =
            validateOption(
                appliedSort,
                sortOptions,
                "Newest"
            );

        const selectedButton =
            modalRef.current?.querySelector(
                `[data-filter-group="sort"][data-filter-value="${selectedSort}"]`
            );

        selectedButton?.focus({
            preventScroll: true
        });

    }, [isOpen, appliedSort]);

    /* =====================================================
       OUTSIDE CLICK AND ESCAPE
       ===================================================== */

    useEffect(() => {
        if (!isOpen) return;

        function handleOutsideClick(event) {
            const target = event.target;

            if (!(target instanceof Node)) {
                return;
            }

            const insidePopup =
                modalRef.current?.contains(
                    target
                );

            const insideAnchor =
                anchorRef?.current?.contains(
                    target
                );

            if (
                !insidePopup &&
                !insideAnchor
            ) {
                closeRef.current?.();
            }
        }

        function handleEscape(event) {
            if (
                event.key !== "Escape" ||
                event.defaultPrevented
            ) {
                return;
            }

            const activeElement =
                document.activeElement;

            const insidePopup =
                modalRef.current?.contains(
                    activeElement
                );

            const insideAnchor =
                anchorRef?.current?.contains(
                    activeElement
                );

            if (
                !insidePopup &&
                !insideAnchor
            ) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();

            closeRef.current?.();

            anchorRef?.current?.focus({
                preventScroll: true
            });
        }

        document.addEventListener(
            "pointerdown",
            handleOutsideClick
        );

        /*
         * Capture Escape before it reaches the
         * parent Resident Profile dialog.
         */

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

    }, [
        isOpen,
        anchorRef
    ]);

    /* =====================================================
       CLOSE FILTER
       ===================================================== */

    function closeFilter() {
        onClose?.();

        anchorRef?.current?.focus({
            preventScroll: true
        });
    }

    /* =====================================================
       SELECT FILTER OPTION
       ===================================================== */

    function selectOption(key, value) {
        setDraftFilters(previous => ({
            ...previous,

            [key]:
                key !== "sort" &&
                previous[key] === value

                    ? ""

                    : value
        }));
    }

    /* =====================================================
       RESET FILTERS

       Changes the draft only.
       ===================================================== */

    function handleReset() {
        setDraftFilters({
            ...defaults
        });
    }

    /* =====================================================
       APPLY FILTERS
       ===================================================== */

    function handleApply() {
        const validatedFilters =
            normalizeFilters(
                draftFilters,
                profileMode
            );

        onApply?.(validatedFilters);

        closeFilter();
    }

    /* =====================================================
       KEYBOARD NAVIGATION
       ===================================================== */

    function handleOptionKeyDown(
        event,
        key,
        options,
        index
    ) {
        let nextIndex;

        switch (event.key) {
            case "ArrowRight":
            case "ArrowDown":

                nextIndex =
                    (index + 1) %
                    options.length;

                break;

            case "ArrowLeft":
            case "ArrowUp":

                nextIndex =
                    (
                        index -
                        1 +
                        options.length
                    ) % options.length;

                break;

            case "Home":

                nextIndex = 0;

                break;

            case "End":

                nextIndex =
                    options.length - 1;

                break;

            default:
                return;
        }

        event.preventDefault();
        event.stopPropagation();

        const nextValue =
            options[nextIndex].value;

        if (key === "sort") {
            setDraftFilters(previous => ({
                ...previous,
                sort: nextValue
            }));
        }

        modalRef.current
            ?.querySelector(
                `[data-filter-group="${key}"][data-filter-index="${nextIndex}"]`
            )
            ?.focus({
                preventScroll: true
            });
    }

    /* =====================================================
       RENDER FILTER SECTION
       ===================================================== */

    function renderSection(
        key,
        label,
        options
    ) {
        const sectionTitleId =
            `${titleId}-${key}`;

        const isSort =
            key === "sort";

        return (
            <div
                className="RecordsAdminFilter-section"
                key={key}
            >

                <h3 id={sectionTitleId}>
                    {label}
                </h3>

                <div
                    className="RecordsAdminFilter-options"
                    role={
                        isSort
                            ? "radiogroup"
                            : "group"
                    }
                    aria-labelledby={
                        sectionTitleId
                    }
                >

                    {options.map((option, index) => {

                        const selected =
                            draftFilters[key] ===
                            option.value;

                        return (
                            <button
                                key={option.value}
                                type="button"

                                className={`RecordsAdminFilter-option${
                                    selected
                                        ? " selected"
                                        : ""
                                }`}

                                role={
                                    isSort
                                        ? "radio"
                                        : undefined
                                }

                                aria-checked={
                                    isSort
                                        ? selected
                                        : undefined
                                }

                                aria-pressed={
                                    !isSort
                                        ? selected
                                        : undefined
                                }

                                tabIndex={
                                    isSort
                                        ? selected
                                            ? 0
                                            : -1
                                        : 0
                                }

                                data-filter-group={
                                    key
                                }

                                data-filter-value={
                                    option.value
                                }

                                data-filter-index={
                                    index
                                }

                                onClick={() =>
                                    selectOption(
                                        key,
                                        option.value
                                    )
                                }

                                onKeyDown={event =>
                                    handleOptionKeyDown(
                                        event,
                                        key,
                                        options,
                                        index
                                    )
                                }
                            >

                                {option.label}

                            </button>
                        );
                    })}

                </div>

            </div>
        );
    }

    /* =====================================================
       CLOSED STATE
       ===================================================== */

    if (!isOpen) return null;

    /* =====================================================
       FILTER INTERFACE
       ===================================================== */

    return (
        <div
            ref={modalRef}

            className={`RecordsAdminFilter-modal${
                profileMode
                    ? " RecordsAdminFilter-profile"
                    : ""
            }`}

            role="dialog"
            aria-modal="false"
            aria-labelledby={titleId}
        >

            {/* =============================================
               FILTER HEADER
               ============================================= */}

            <h2
                id={titleId}
                className="RecordsAdminFilter-title"
            >

                Filters

            </h2>

            {/* =============================================
               SORT OPTIONS
               ============================================= */}

            {renderSection(
                "sort",
                "SORT",
                sortOptions
            )}

            {/* =============================================
               STATUS OPTIONS
               ============================================= */}

            {renderSection(
                "status",
                "STATUS",
                statusOptions
            )}

            {/* =============================================
               PROFILE REPORT TYPE
               ============================================= */}

            {profileMode &&

                renderSection(
                    "type",
                    "TYPE",
                    typeOptions
                )

            }

            {/* =============================================
               PROFILE REPORT PRIORITY
               ============================================= */}

            {profileMode &&

                renderSection(
                    "priority",
                    "PRIORITY",
                    priorityOptions
                )

            }

            {/* =============================================
               FILTER ACTIONS
               ============================================= */}

            <div className="RecordsAdminFilter-footer">

                <button
                    type="button"
                    className="RecordsAdminFilter-reset"
                    onClick={handleReset}
                >

                    Reset

                </button>

                <button
                    type="button"
                    className="RecordsAdminFilter-apply"
                    onClick={handleApply}
                >

                    Apply Filters

                </button>

            </div>

        </div>
    );
}