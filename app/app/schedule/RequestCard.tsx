import type { CourseRequest } from "@/lib/requests";
import { fmt } from "@/utils";
import styles from "./RequestCard.module.css";

const STATUS_LABELS: Record<CourseRequest["status"], string> = {
    pending: "Waiting for approval",
    approved: "Approved, enrolled",
    waitlisted: "Approved, waitlisted",
    denied: "Denied",
};

export default function RequestCard({ request: r }: { request: CourseRequest }) {
    return (
        <article className={styles.card}>
            <header className={styles.header}>
                <p className={styles.title}>
                    <span className={styles.code}>{r.courseId}</span> {r.courseTitle}
                </p>
                <span className={styles.badge} data-status={r.status}>
                    {STATUS_LABELS[r.status]}
                </span>
            </header>

            <ul className={styles.sections}>
                {r.sections.map((s) => (
                    <li key={s.sectionId}>{fmt.sectionBrief(s)}</li>
                ))}
            </ul>

            {r.adminNote && (
                <p className={styles.note}>
                    <strong>Note from admin:</strong> {r.adminNote}
                </p>
            )}
        </article>
    );
}