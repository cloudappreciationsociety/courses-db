import { cx } from "@/utils";
import styles from "./CourseTitle.module.css";

export type CourseTitleData = {
    courseId: string;
    title: string;
    credits?: string | number | null;
};

// "CS-UY 3083 (3 credits)" over "Introduction to Databases"
export default function CourseTitle({
    course: c,
    size = "default",
    as: Heading = "h2",
}: {
    course: CourseTitleData;
    size?: "default" | "large";
    as?: "h2" | "h3" | "p";
}) {
    const credits = c.credits == null ? null : Number(c.credits);

    return (
        <Heading className={cx(styles.title, size === "large" && styles.large)}>
            <span className={styles.code}>
                {c.courseId}
                {credits !== null && (
                    <span className={styles.credits}>
                        ({credits} {credits === 1 ? "credit" : "credits"})
                    </span>
                )}
            </span>
            <span className={styles.name}>{c.title}</span>
        </Heading>
    );
}
