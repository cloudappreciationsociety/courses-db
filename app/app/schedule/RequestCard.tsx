import type { CourseRequest } from "@/lib/requests";
import CourseTitle from "@/components/course/CourseTitle";
import SectionBrief from "@/components/section/SectionBrief";
import Badge, { type Tone } from "@/components/ui/Badge";
import ui from "@/components/ui/ui.module.css";
import { cx } from "@/utils";
import styles from "./RequestCard.module.css";

const STATUS: Record<CourseRequest["status"], { label: string; tone: Tone }> = {
    pending: { label: "Waiting for approval", tone: "info" },
    approved: { label: "Approved, enrolled", tone: "success" },
    waitlisted: { label: "Approved, waitlisted", tone: "warning" },
    denied: { label: "Denied", tone: "danger" },
};

function getStatusLabel(r: CourseRequest) {
    const status = STATUS[r.status];

    let message = `${status.label}: `;

    if (r.reviewedAt) {
        message += `Updated ${(new Date(r.reviewedAt)).toLocaleString()}`
    } else if (r.submittedAt) {
        message += `Submitted ${(new Date(r.submittedAt)).toLocaleString()}`
    }

    return message;
}

export default function RequestCard({ request: r }: { request: CourseRequest }) {
    const status = STATUS[r.status];

    return (
        <article className={cx(ui.card, styles.card)}>
            <header className={styles.header}>
                <CourseTitle course={r.course} as="h3" />
                <Badge tone={status.tone}>{getStatusLabel(r)}</Badge>
            </header>

            <div className={styles.body}>
                <ul className={ui.plainList}>
                    {r.sections.map((s) => (
                        <li key={s.sectionId} className={ui.muted}>
                            <SectionBrief section={s} />
                        </li>
                    ))}
                </ul>

                {r.adminNote && (
                    <p className={cx(ui.row, styles.note)}>
                        <strong>Note from admin:</strong> {r.adminNote}
                    </p>
                )}

                {r.reviewedAt && (
                    <span className={cx(styles.note)}>

                    </span>
                )}
            </div>
        </article>
    );
}
