"use client";

import {
    useEffect,
    useRef,
    useState
} from "react";

/* =========================================================
   AVAILABLE SORT OPTIONS
   ========================================================= */

const sortOptions = [
    "Newest",
    "Oldest",
    "A-Z"
];

const DEFAULT_SORT = "Newest";

/* =========================================================
   USER ACCOUNTS FILTER
   ========================================================= */

export default function AdminFilter({
    isOpen = false,
    onClose,
    onApply,
    filters,
    anchorRef
}) {
    const panelRef = useRef(null);
    const selectedOptionRef = useRef(null);
    const closeRef = useRef(onClose);

    const [selectedSort, setSelectedSort] =
        useState(DEFAULT_SORT);

    closeRef.current = onClose;

    /* =====================================================
       LOAD APPLIED FILTERS
       ===================================================== */

    useEffect(() => {
        if (!isOpen) return;

        const currentSort =
            filters?.sort || DEFAULT_SORT;

        setSelectedSort(
            sortOptions.includes(currentSort)
                ? currentSort
                : DEFAULT_SORT
        );

    }, [
        isOpen,
        filters?.sort
    ]);

    /* =====================================================
       POPUP FOCUS MANAGEMENT
       ===================================================== */

    useEffect(() => {
        if (!isOpen) return;

        selectedOptionRef.current?.focus();

    }, [isOpen]);

    /* =====================================================
       OUTSIDE CLICK AND ESCAPE HANDLING
       ===================================================== */

    useEffect(() => {
        if (!isOpen) return;

        function handleOutsideClick(event) {
            const target = event.target;

            if (!(target instanceof Node)) {
                return;
            }

            const clickedInsidePanel =
                panelRef.current?.contains(target);

            const clickedAnchor =
                anchorRef?.current?.contains(target);

            if (
                !clickedInsidePanel &&
                !clickedAnchor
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

            const focusedInsidePanel =
                panelRef.current?.contains(
                    activeElement
                );

            const focusedAnchor =
                anchorRef?.current?.contains(
                    activeElement
                );

            if (
                !focusedInsidePanel &&
                !focusedAnchor
            ) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();

            closeRef.current?.();

            anchorRef?.current?.focus();
        }

        document.addEventListener(
            "pointerdown",
            handleOutsideClick
        );

        document.addEventListener(
            "keydown",
            handleEscape
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleEscape
            );
        };

    }, [
        isOpen,
        anchorRef
    ]);

    /* =====================================================
       CLOSE FILTER AND RESTORE FOCUS
       ===================================================== */

    function closeFilter() {
        onClose?.();

        anchorRef?.current?.focus();
    }

    /* =====================================================
       RESET DRAFT FILTER
       ===================================================== */

    function handleReset() {
        setSelectedSort(DEFAULT_SORT);
    }

    /* =====================================================
       APPLY FILTER
       ===================================================== */

    function handleApply() {
        onApply?.({
            sort: selectedSort
        });

        closeFilter();
    }

    /* =====================================================
       KEYBOARD NAVIGATION
       ===================================================== */

    function handleOptionKeyDown(event, index) {
        let nextIndex;

        switch (event.key) {
            case "ArrowRight":
            case "ArrowDown":

                nextIndex =
                    (index + 1) %
                    sortOptions.length;

                break;

            case "ArrowLeft":
            case "ArrowUp":

                nextIndex =
                    (
                        index -
                        1 +
                        sortOptions.length
                    ) % sortOptions.length;

                break;

            case "Home":

                nextIndex = 0;

                break;

            case "End":

                nextIndex =
                    sortOptions.length - 1;

                break;

            default:
                return;
        }

        event.preventDefault();

        setSelectedSort(
            sortOptions[nextIndex]
        );

        panelRef.current
            ?.querySelector(
                `[data-sort-index="${nextIndex}"]`
            )
            ?.focus();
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
            ref={panelRef}
            id="admin-user-accounts-filter"
            className="admin-user-filter-modal"
            role="dialog"
            aria-labelledby="admin-user-filter-title"
        >

            {/* =============================================
               FILTER HEADER
               ============================================= */}

            <div className="admin-user-filter-header">

                <h2 id="admin-user-filter-title">
                    Filters
                </h2>

            </div>

            {/* =============================================
               SORT OPTIONS
               ============================================= */}

            <div className="admin-user-filter-section">

                <h3 id="admin-user-sort-title">
                    SORT
                </h3>

                <div
                    className="admin-user-filter-options"
                    role="radiogroup"
                    aria-labelledby="admin-user-sort-title"
                >

                    {sortOptions.map((option, index) => {

                        const isSelected =
                            selectedSort === option;

                        return (
                            <button
                                key={option}
                                ref={
                                    isSelected
                                        ? selectedOptionRef
                                        : null
                                }
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                tabIndex={
                                    isSelected ? 0 : -1
                                }
                                data-sort-index={index}
                                className={`admin-user-filter-option${
                                    isSelected
                                        ? " active"
                                        : ""
                                }`}
                                onClick={() =>
                                    setSelectedSort(option)
                                }
                                onKeyDown={event =>
                                    handleOptionKeyDown(
                                        event,
                                        index
                                    )
                                }
                            >
                                {option}
                            </button>
                        );
                    })}

                </div>

            </div>

            {/* =============================================
               FILTER ACTIONS
               ============================================= */}

            <div className="admin-user-filter-actions">

                <button
                    type="button"
                    className="admin-user-filter-reset"
                    onClick={handleReset}
                >
                    Reset
                </button>

                <button
                    type="button"
                    className="admin-user-filter-apply"
                    onClick={handleApply}
                >
                    Apply Filters
                </button>

            </div>

        </div>
    );
}