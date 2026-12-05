import type { ReactNode } from "react";
import { cx } from "@/utils";
import styles from "./Alert.module.css";

// A boxed message: errors from actions, results of verify/enroll
export default function Alert({
    tone = "error",
    className,
    children,
}: {
    tone?: "error" | "success";
    className?: string;
    children: ReactNode;
}) {
    return (
        <p role={tone === "error" ? "alert" : "status"} className={cx(styles.alert, styles[tone], className)}>
            {children}
        </p>
    );
}
