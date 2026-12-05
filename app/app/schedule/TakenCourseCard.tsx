import type { EnrolledCourseWithSections } from "@/lib/queries";
import CourseTitle from "@/components/course/CourseTitle";
import SectionBrief from "@/components/section/SectionBrief";
import ui from "@/components/ui/ui.module.css";
import { cmp, cx } from "@/utils";
import styles from "./TakenCourseCard.module.css";

export default function TakenCourseCard({ course: c }: { course: EnrolledCourseWithSections }) {
    const grade = c.sections[0].enrollment.grade;

    return (
        <li className={cx(ui.card, styles.card)}>
            <header className={styles.header}>
                <CourseTitle course={c} />
                <span className={grade ? styles.grade : ui.muted}>{grade || "No grade"}</span>
            </header>

            <ul className={ui.plainList}>
                {c.sections.toSorted(cmp.section).map((s) => (
                    <li key={s.sectionId} className={ui.row}>
                        <SectionBrief section={s} fields={["title", "instructors"]} truncate />
                    </li>
                ))}
            </ul>
        </li>
    );
}
