import type { ReactNode } from "react";
import { cx } from "@/utils";
import styles from "./Badge.module.css";

export type Tone = "info" | "success" | "warning" | "danger";

// Small rounded label: request statuses, enrolling tab
export default function Badge({ tone = "info", children }: { tone?: Tone; children: ReactNode }) {
    return <span className={cx(styles.badge, styles[tone])}>{children}</span>;
}
