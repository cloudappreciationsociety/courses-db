import type { ReactNode } from "react";
import { cx } from "@/utils";
import Topbar from "@/components/topbar/Topbar";
import ui from "@/components/ui/ui.module.css";
import styles from "./Page.module.css";

export default function Page({
    title,
    description,
    narrow = false,
    children,
}: {
    title: string;
    description?: ReactNode;
    narrow?: boolean;
    children: ReactNode;
}) {
    return (
        <main className={styles.page}>
            <Topbar />

            <div className={cx(styles.content, narrow && styles.narrow)}>
                <header className={styles.header}>
                    <h1 className={styles.title}>{title}</h1>
                    {description && <p className={ui.muted}>{description}</p>}
                </header>

                {children}
            </div>
        </main>
    );
}
