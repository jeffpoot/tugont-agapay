"use client";

import {
    useEffect,
    useRef,
    useState
} from "react";

/* =========================================================
   SHARED ANIMATED STATISTICS COUNTER
   ========================================================= */

export default function AnimatedCount({
    value = 0,
    duration = 650,
    suffix = "",
    decimals = 0,
    enabled = true
}) {
    const target = Number(value);

    const safeValue =
        Number.isFinite(target) ? target : 0;

    const [displayValue, setDisplayValue] =
        useState(0);

    const currentValue = useRef(0);

    useEffect(() => {
        const preference = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        );

        let animationFrame = null;

        function stopAnimation() {
            if (animationFrame !== null) {
                cancelAnimationFrame(animationFrame);
                animationFrame = null;
            }
        }

        function showFinalValue() {
            stopAnimation();

            currentValue.current = safeValue;
            setDisplayValue(safeValue);
        }

        function handlePreferenceChange(event) {
            if (event.matches) {
                showFinalValue();
            }
        }

        preference.addEventListener(
            "change",
            handlePreferenceChange
        );

        if (
            !enabled ||
            preference.matches ||
            duration <= 0
        ) {
            showFinalValue();
        } else {
            const startValue = currentValue.current;

            const startTime = performance.now();

            function animate(currentTime) {
                const progress = Math.min(
                    (currentTime - startTime) / duration,
                    1
                );

                /* Cubic ease-out */

                const easedProgress =
                    1 - Math.pow(1 - progress, 3);

                const nextValue =
                    startValue +
                    (safeValue - startValue) *
                    easedProgress;

                currentValue.current = nextValue;

                setDisplayValue(nextValue);

                if (progress < 1) {
                    animationFrame =
                        requestAnimationFrame(animate);
                } else {
                    showFinalValue();
                }
            }

            animationFrame =
                requestAnimationFrame(animate);
        }

        return () => {
            stopAnimation();

            preference.removeEventListener(
                "change",
                handlePreferenceChange
            );
        };

    }, [
        safeValue,
        duration,
        enabled
    ]);

    function formatNumber(number) {
        return number.toLocaleString("en-US", {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
        });
    }

    return (
        <>

            <span
                className="ta-count-visual"
                aria-hidden="true"
            >
                {formatNumber(
                    enabled
                        ? displayValue
                        : safeValue
                )}
                {suffix}
            </span>

            <span className="ta-count-final">
                {formatNumber(safeValue)}
                {suffix}
            </span>

        </>
    );
}