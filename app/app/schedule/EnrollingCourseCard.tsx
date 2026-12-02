import type { CourseWithSections, EnrolledCourseWithSections, SectionWithDetails } from "@/lib/queries";
import type { SectionCheck } from "@/lib/registration/types";
import styles from "./EnrollingCourseCard.module.css";
import { fmt } from "@/utils";
import { CourseTitle } from "@/components/shared/CourseCard";
import EnrollmentStatusIcon, { type StatusKind } from "./EnrollmentStatusIcon";

type CardCourse = Omit<CourseWithSections, "sections"> & {
    sections: (SectionWithDetails & Partial<Pick<EnrolledCourseWithSections["sections"][number], "enrollment">>)[];
};

type StatusDetails = {
    kind: StatusKind;
    messages: string[];
};

// A section already in takes (the enrolled list) shows its own status; a cart section shows
// the latest verify/enroll result for it, if there is one.
function getStatusDetails(s: CardCourse["sections"][number], check: SectionCheck | undefined): StatusDetails {
    if (check) {
        const messages = [...check.messages];
        if (check.status === "waitlisted" && check.waitlistPosition) {
            messages.unshift(fmt.waitlistPosition(check.waitlistPosition));
        }
        return { kind: check.status, messages };
    }

    if (s.enrollment?.status === "enrolled") {
        return { kind: "enrolled", messages: [] };
    }

    if (s.enrollment?.status === "waitlisted") {
        return {
            kind: "waitlisted",
            messages: s.enrollment.waitlistPosition ? [fmt.waitlistPosition(s.enrollment.waitlistPosition)] : [],
        };
    }

    return { kind: "unchecked", messages: [] };
}

function EnrollingSection({ section: s, check }: { section: CardCourse["sections"][number]; check?: SectionCheck }) {
    const { kind, messages } = getStatusDetails(s, check);

    return (
        <tr className={styles.row}>
            <th scope="row" data-label="Section" className={styles.name}>
                {fmt.sectionTitle(s)}
            </th>
            <td data-label="Instructor">{fmt.instructors(s)}</td>
            <td data-label="Location">{fmt.location(s)}</td>
            <td data-label="Time">{fmt.timeSlot(s)}</td>
            <td data-label="Class Status">
                <span className={styles.status} data-status={s.status}>
                    {fmt.sectionStatusLabel(s)}
                </span>
            </td>
            <td data-label="Enrollment Status">
                <EnrollmentStatusIcon kind={kind} messages={messages} />
            </td>
        </tr>
    );
}

export default function EnrollingCourseCard({
    course: c,
    checks,
}: {
    course: CardCourse;
    checks?: Record<number, SectionCheck>;
}) {
    const sections = c.sections.toSorted(
        (a, b) => a.component.localeCompare(b.component) || a.sectionCode.localeCompare(b.sectionCode),
    );

    return (
        <article className={styles.card}>
            <header className={styles.header}>
                <CourseTitle course={c} />
            </header>

            <table className={styles.table}>
                <thead className={styles.columns}>
                    <tr>
                        <th scope="col">Section</th>
                        <th scope="col">Instructor</th>
                        <th scope="col">Location</th>
                        <th scope="col">Time</th>
                        <th scope="col">Class Status</th>
                        <th scope="col">Enrollment Status</th>
                    </tr>
                </thead>
                <tbody>
                    {sections.map((s) => (
                        <EnrollingSection key={s.sectionId} section={s} check={checks?.[s.sectionId]} />
                    ))}
                </tbody>
            </table>
        </article>
    );
}