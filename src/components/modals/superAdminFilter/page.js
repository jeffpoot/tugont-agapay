"use client";

import {
    useEffect,
    useId,
    useRef
} from "react";

import "@/app/style/super_admin.css";

/* =========================================================
   DEFAULT FILTER CONFIGURATION
   ========================================================= */

export const DEFAULT_FILTERS = {
    sort: "newest",
    type: "",
    status: "",
    priority: ""
};

/* =========================================================
   AVAILABLE FILTER OPTIONS
   ========================================================= */

const groups = [
    {
        key: "sort",
        label: "SORT",
        options: [
            ["newest", "Newest"],
            ["az", "A-Z Listing"],
            ["za", "Z-A"],
            ["oldest", "Oldest"]
        ]
    },
    {
        key: "type",
        label: "TYPE",
        options: [
            ["community_complaint", "Complaint"],
            ["disaster_report", "Disaster"]
        ]
    },
    {
        key: "status",
        label: "STATUS",
        options: [
            ["pending", "Pending"],
            ["in_progress", "In Progress"],
            ["resolved", "Resolved"],
            ["rejected", "Rejected"]
        ]
    },
    {
        key: "priority",
        label: "PRIORITY",
        options: [
            ["urgent", "Urgent"],
            ["attention_needed", "Attention Needed"],
            ["non_urgent", "Non-Urgent"]
        ]
    }
];

/* =========================================================
   SUPER ADMIN REPORT FILTER
   ========================================================= */

export default function SuperAdminFilter({
    isOpen = false,
    draftFilters = DEFAULT_FILTERS,
    setDraftFilters,
    onApply,
    onReset,
    onClose
}) {
    const popupRef = useRef(null);
    const anchorRef = useRef(null);
    const closeRef = useRef(onClose);

    const titleId = useId();

    /* =====================================================
       KEEP CLOSE CALLBACK UPDATED
       ===================================================== */

    useEffect(() => {
        closeRef.current = onClose;
    }, [onClose]);

    /* =====================================================
       INITIAL FOCUS AND POPUP LIFECYCLE
       ===================================================== */

    useEffect(() => {
        if (!isOpen) return;

        const popup = popupRef.current;

        if (!popup) return;

        const wrapper = popup.closest(
            ".manage-reports-filter-wrapper"
        );

        const anchor = wrapper?.querySelector(
            ".manage-reports-filter"
        );

        anchorRef.current = anchor || null;

        const selectedOption =
            popup.querySelector(
                '[data-filter-group="sort"][aria-checked="true"]'
            ) ||
            popup.querySelector(
                '[data-filter-group="sort"]'
            );

        selectedOption?.focus({
            preventScroll: true
        });

        /* =================================================
           OUTSIDE CLICK
           ================================================= */

        function handleOutsideClick(event) {
            const target = event.target;

            if (!(target instanceof Node)) {
                return;
            }

            const clickedInsidePopup =
                popup.contains(target);

            const clickedAnchor =
                anchor?.contains(target);

            if (
                !clickedInsidePopup &&
                !clickedAnchor
            ) {
                closeRef.current?.();
            }
        }

        /* =================================================
           ESCAPE KEY
           ================================================= */

        function handleEscape(event) {
            if (
                event.key !== "Escape" ||
                event.defaultPrevented
            ) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();

            closeRef.current?.();

            anchor?.focus({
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

        /* =================================================
           CLEANUP
           ================================================= */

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

            anchorRef.current = null;
        };

    }, [isOpen]);

    /* =====================================================
       SELECT FILTER OPTION
       ===================================================== */

    function selectOption(key, value) {
        setDraftFilters?.(previous => ({
            ...previous,

            [key]:
                key !== "sort" &&
                previous[key] === value
                    ? ""
                    : value
        }));
    }

    /* =====================================================
       RESTORE FILTER BUTTON FOCUS
       ===================================================== */

    function restoreFocus() {
        anchorRef.current?.focus({
            preventScroll: true
        });
    }

    /* =====================================================
       APPLY FILTERS

       Retains the existing parent implementation.
       ===================================================== */

    function handleApply() {
        onApply?.();

        restoreFocus();
    }

    /* =====================================================
       RESET FILTERS

       Retains the existing immediate reset behavior.
       ===================================================== */

    function handleReset() {
        onReset?.();

        restoreFocus();
    }

    /* =====================================================
       KEYBOARD NAVIGATION
       ===================================================== */

    function handleOptionKeyDown(
        event,
        group,
        currentIndex
    ) {
        const optionCount =
            group.options.length;

        let nextIndex;

        switch (event.key) {

            case "ArrowRight":
            case "ArrowDown":

                nextIndex =
                    (currentIndex + 1) %
                    optionCount;

                break;

            case "ArrowLeft":
            case "ArrowUp":

                nextIndex =
                    (
                        currentIndex -
                        1 +
                        optionCount
                    ) % optionCount;

                break;

            case "Home":

                nextIndex = 0;

                break;

            case "End":

                nextIndex =
                    optionCount - 1;

                break;

            default:
                return;
        }

        event.preventDefault();
        event.stopPropagation();

        const nextValue =
            group.options[nextIndex][0];

        /*
         * Sorting behaves as a radio group.
         * Other groups require an explicit selection.
         */

        if (group.key === "sort") {
            selectOption(
                group.key,
                nextValue
            );
        }

        popupRef.current
            ?.querySelector(
                `[data-filter-group="${group.key}"][data-filter-index="${nextIndex}"]`
            )
            ?.focus({
                preventScroll: true
            });
    }

    /* =====================================================
       RENDER FILTER GROUP
       ===================================================== */

    function renderGroup(group) {
        const groupId =
            `${titleId}-${group.key}`;

        const isSort =
            group.key === "sort";

        return (
            <div
                className="superadmin-filter-group"
                key={group.key}
            >

                {/* Group Label */}

                <h3 id={groupId}>
                    {group.label}
                </h3>

                {/* Filter Options */}

                <div
                    className="superadmin-filter-options"
                    role={
                        isSort
                            ? "radiogroup"
                            : "group"
                    }
                    aria-labelledby={groupId}
                >

                    {group.options.map(
                        ([value, label], index) => {

                            const selected =
                                draftFilters[group.key] === value;

                            return (
                                <button
                                    key={value}
                                    type="button"

                                    className={`superadmin-filter-option${
                                        selected
                                            ? " is-selected"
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
                                        group.key
                                    }

                                    data-filter-index={
                                        index
                                    }

                                    onClick={() =>
                                        selectOption(
                                            group.key,
                                            value
                                        )
                                    }

                                    onKeyDown={event =>
                                        handleOptionKeyDown(
                                            event,
                                            group,
                                            index
                                        )
                                    }
                                >

                                    {label}

                                </button>
                            );
                        }
                    )}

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
        <section
            ref={popupRef}
            className="superadmin-filter-popup"
            role="dialog"
            aria-modal="false"
            aria-labelledby={titleId}
        >

            {/* =============================================
               FILTER HEADER
               ============================================= */}

            <h2 id={titleId}>

                Filters

            </h2>

            {/* =============================================
               FILTER GROUPS
               ============================================= */}

            {groups.map(renderGroup)}

            {/* =============================================
               FILTER ACTIONS
               ============================================= */}

            <div className="superadmin-filter-actions">

                <button
                    type="button"
                    className="superadmin-filter-reset"
                    onClick={handleReset}
                >

                    Reset

                </button>

                <button
                    type="button"
                    className="superadmin-filter-apply"
                    onClick={handleApply}
                >

                    Apply Filters

                </button>

            </div>

        </section>
    );
}