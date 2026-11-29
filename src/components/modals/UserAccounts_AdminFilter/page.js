"use client";

import { useEffect, useRef, useState } from "react";

const sortOptions = [
    "Newest",
    "Oldest",
    "A-Z"
];

export default function AdminFilter({
    isOpen,
    onClose,
    onApply,
    filters,
    anchorRef
}) {

    const panelRef = useRef(null);

    const [selectedSort, setSelectedSort] =
        useState("Newest");

    /* ========================================================
       LOAD CURRENT FILTER
       ======================================================== */

    useEffect(() => {

        if (isOpen) {

            setSelectedSort(
                filters?.sort || "Newest"
            );

        }

    }, [isOpen, filters?.sort]);

    /* ========================================================
       CLOSE WHEN CLICKING OUTSIDE OR PRESSING ESCAPE
       ======================================================== */

    useEffect(() => {

        if (!isOpen) return;

        function handleOutsideClick(event) {

            const clickedInsidePanel =
                panelRef.current?.contains(event.target);

            const clickedFilterButton =
                anchorRef?.current?.contains(event.target);

            if (
                !clickedInsidePanel &&
                !clickedFilterButton
            ) {

                onClose?.();

            }

        }

        function handleEscape(event) {

            if (event.key === "Escape") {

                onClose?.();

            }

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

    }, [isOpen, onClose, anchorRef]);

    /* ========================================================
       RESET FILTER
       ======================================================== */

    function handleReset() {

        setSelectedSort("Newest");

    }

    /* ========================================================
       APPLY FILTER
       ======================================================== */

    function handleApply() {

        onApply?.({
            sort: selectedSort
        });

        onClose?.();

    }

    if (!isOpen) return null;

    return (

        <div
            ref={panelRef}
            id="admin-user-accounts-filter"
            className="admin-user-filter-modal"
            role="dialog"
            aria-labelledby="admin-user-filter-title"
        >

            {/* Filter Header */}

            <div className="admin-user-filter-header">

                <h2 id="admin-user-filter-title">
                    Filters
                </h2>

            </div>

            {/* Sort Options */}

            <div className="admin-user-filter-section">

                <h3>SORT</h3>

                <div className="admin-user-filter-options">

                    {sortOptions.map(option => (

                        <button
                            key={option}
                            type="button"
                            className={`admin-user-filter-option ${
                                selectedSort === option
                                    ? "active"
                                    : ""
                            }`}
                            onClick={() =>
                                setSelectedSort(option)
                            }
                            aria-pressed={
                                selectedSort === option
                            }
                        >

                            {option}

                        </button>

                    ))}

                </div>

            </div>

            {/* Filter Actions */}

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