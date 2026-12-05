import type { ReactNode } from "react";
import ui from "@/components/ui/ui.module.css";
import styles from "./PageSection.module.css";

// A titled block within a page ("Shopping cart", "Enrolled courses") with a summary
export default function PageSection({
    title,
    summary,
    children,
}: {
    title: string;
    summary?: ReactNode;
    children: ReactNode;
}) {
    return (
        <section className={styles.section}>
            <header className={styles.header}>
                <h2 className={styles.title}>{title}</h2>
                {summary && <span className={ui.muted}>{summary}</span>}
            </header>
            {children}
        </section>
    );
}
