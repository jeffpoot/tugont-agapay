"use client";

import { useEffect } from "react";

let lockCount = 0;
let previousStyles = null;

export default function useScrollLock(isLocked = true) {
    useEffect(() => {
        if (!isLocked) return;

        const body = document.body;
        const root = document.documentElement;

        if (lockCount === 0) {
            previousStyles = {
                bodyOverflow: body.style.overflow,
                rootOverflow: root.style.overflow,
                bodyPaddingRight: body.style.paddingRight
            };

            const scrollbarWidth =
                window.innerWidth - root.clientWidth;

            const currentPadding =
                parseFloat(
                    window.getComputedStyle(body).paddingRight
                ) || 0;

            if (scrollbarWidth > 0) {
                body.style.paddingRight =
                    `${currentPadding + scrollbarWidth}px`;
            }

            body.style.overflow = "hidden";
            root.style.overflow = "hidden";
        }

        lockCount += 1;

        let released = false;

        return () => {
            if (released) return;

            released = true;

            lockCount = Math.max(0, lockCount - 1);

            if (lockCount === 0 && previousStyles) {
                body.style.overflow =
                    previousStyles.bodyOverflow;

                root.style.overflow =
                    previousStyles.rootOverflow;

                body.style.paddingRight =
                    previousStyles.bodyPaddingRight;

                previousStyles = null;
            }
        };
    }, [isLocked]);
}