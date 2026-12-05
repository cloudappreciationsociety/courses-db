"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "@iconify/react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import ui from "@/components/ui/ui.module.css";
import { useResultAction } from "@/hooks/useResultAction";
import { cx } from "@/utils";
import { swap } from "./actions";
import tableStyles from "./EnrollingCourseCard.module.css";
import styles from "./SwapRow.module.css";

export type SwapOption = {
    sectionId: number;
    brief: ReactNode; // a <SectionBrief> rendered on the server
    unavailable?: string; // "Full", "Closed", "Canceled": shown instead of the button
};

// An enrolled section's row with a swap button in front. Opening it adds a full-width row
// underneath that lists the other sections of the same component.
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
    const { run, pending, error, clearError } = useResultAction(swap);

    return (
        <>
            <tr className={tableStyles.row}>
                <td className={styles.buttonCell}>
                    <Button
                        variant="neutral"
                        size="round"
                        aria-expanded={open}
                        aria-label="Swap section"
                        title="Swap section"
                        onClick={() => {
                            setOpen(!open);
                            clearError();
                        }}
                    >
                        <Icon icon="carbon:arrows-horizontal" width="1.2rem" height="1.2rem" />
                    </Button>
                </td>
                {children}
            </tr>

            {open && (
                <tr className={styles.panelRow}>
                    <td colSpan={columns} className={styles.panelCell}>
                        <h3 className={cx(ui.eyebrow, styles.panelTitle)}>Swap section</h3>

                        <ul className={ui.plainList}>
                            {options.map((o) => (
                                <li key={o.sectionId} className={cx(ui.row, styles.option)}>
                                    {o.brief}

                                    {o.unavailable ? (
                                        <span className={styles.unavailable}>{o.unavailable}</span>
                                    ) : (
                                        <Button
                                            variant="primary"
                                            size="small"
                                            disabled={pending}
                                            onClick={() => run(sectionId, o.sectionId)}
                                        >
                                            {pending ? "Swapping..." : "Swap"}
                                        </Button>
                                    )}
                                </li>
                            ))}
                        </ul>

                        {error && <Alert className={styles.error}>{error}</Alert>}
                    </td>
                </tr>
            )}
        </>
    );
}
