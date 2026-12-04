"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Icon } from "@iconify/react";
import { swap } from "./actions";
import rowStyles from "./EnrollingCourseCard.module.css";
import styles from "./SwapRow.module.css";

export type SwapOption = {
    sectionId: number;
    title: string; // "Lecture B"
    brief: string; // "T,Th 14:00 - 15:20 · Kendall, Sarah"
    unavailable?: string; // "Full", "Closed", "Canceled": shown instead of a button
};

export default function SwapRow({
    sectionId,
    options,
    columns,
    children,
}: {
    sectionId: number;
    options: SwapOption[];
    columns: number;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    function performSwap(toSectionId: number) {
        startTransition(async () => {
            const result = await swap(sectionId, toSectionId);
            if (result.error) {
                setError(result.error);
            }
        });
    }

    return (
        <>
            <tr className={rowStyles.row}>
                <td className={styles.buttonCell}>
                    <button
                        type="button"
                        className={styles.swapButton}
                        aria-expanded={open}
                        aria-label="Swap section"
                        title="Swap section"
                        onClick={() => {
                            setOpen(!open);
                            setError(null);
                        }}
                    >
                        <Icon icon="carbon:arrows-horizontal" width="1.2rem" height="1.2rem" />
                    </button>
                </td>
                {children}
            </tr>

            {open && (
                <tr className={styles.panelRow}>
                    <td colSpan={columns} className={styles.panelCell}>
                        <h3 className={styles.panelTitle}>Swap section</h3>

                        <ul className={styles.options}>
                            {options.map((o) => (
                                <li key={o.sectionId} className={styles.option}>
                                    <span>
                                        <strong>{o.title}</strong> · {o.brief}
                                    </span>

                                    {o.unavailable ? (
                                        <span className={styles.unavailable}>{o.unavailable}</span>
                                    ) : (
                                        <button
                                            type="button"
                                            className={styles.chooseButton}
                                            disabled={pending}
                                            onClick={() => performSwap(o.sectionId)}
                                        >
                                            {pending ? "Swapping..." : "Swap"}
                                        </button>
                                    )}
                                </li>
                            ))}
                        </ul>

                        {error && (
                            <p role="alert" className={styles.error}>
                                {error}
                            </p>
                        )}
                    </td>
                </tr>
            )}
        </>
    );
}