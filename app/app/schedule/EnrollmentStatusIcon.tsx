"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@iconify/react";
import styles from "./EnrollmentStatusIcon.module.css";

export type StatusKind = "enrolled" | "waitlisted" | "pending" | "blocked" | "unchecked";

const ICONS: Record<StatusKind, { icon: string; label: string }> = {
    enrolled: { icon: "carbon:checkmark-filled", label: "Enrolled" },
    waitlisted: { icon: "carbon:time-filled", label: "Waitlisted" },
    pending: { icon: "carbon:hourglass", label: "Waiting for approval" },
    blocked: { icon: "carbon:warning-filled", label: "Cannot enroll" },
    unchecked: { icon: "carbon:circle-dash", label: "Not verified yet" },
};

const GAP = 8; // px between the icon and the tooltip
const TOOLTIP_WIDTH = 352; // matches max-width: 22rem in the CSS

// Viewport coordinates of the tooltip: vertically centred on the icon, to its right,
// or to its left when there is no room on the right.
type Position = { top: number; left?: number; right?: number };

export default function EnrollmentStatusIcon({ kind, messages }: { kind: StatusKind; messages: string[] }) {
    const { icon, label } = ICONS[kind];
    const iconRef = useRef<HTMLSpanElement>(null);
    const tooltipId = useId();
    const [position, setPosition] = useState<Position | null>(null);

    function show() {
        const rect = iconRef.current?.getBoundingClientRect();
        if (!rect) return;

        const top = rect.top + rect.height / 2;
        const roomOnRight = window.innerWidth - rect.right - GAP >= TOOLTIP_WIDTH;

        setPosition(
            roomOnRight
                ? { top, left: rect.right + GAP }
                : { top, right: window.innerWidth - rect.left + GAP },
        );
    }

    function hide() {
        setPosition(null);
    }

    // The tooltip is positioned in viewport coordinates, so close it if the page moves under it.
    useEffect(() => {
        if (!position) return;

        window.addEventListener("scroll", hide, true); // capture: also scrolls of inner containers
        window.addEventListener("resize", hide);
        return () => {
            window.removeEventListener("scroll", hide, true);
            window.removeEventListener("resize", hide);
        };
    }, [position]);

    return (
        <span
            ref={iconRef}
            className={styles.icon}
            data-kind={kind}
            tabIndex={0}
            role="img"
            aria-label={[label, ...messages].join(" ")}
            aria-describedby={position ? tooltipId : undefined}
            onMouseEnter={show}
            onMouseLeave={hide}
            onFocus={show}
            onBlur={hide}
        >
            <Icon icon={icon} width="1.4rem" height="1.4rem" />

            {position &&
                createPortal(
                    <div id={tooltipId} role="tooltip" className={styles.tooltip} style={position}>
                        <strong>{label}</strong>
                        {messages.map((m) => (
                            <span key={m}>{m}</span>
                        ))}
                    </div>,
                    document.body,
                )}
        </span>
    );
}