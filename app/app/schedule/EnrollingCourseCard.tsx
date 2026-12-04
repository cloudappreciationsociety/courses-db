import type { CourseWithSections, EnrolledCourseWithSections, SectionWithDetails } from "@/lib/queries";
import type { SectionCheck } from "@/lib/registration/types";
import styles from "./EnrollingCourseCard.module.css";
import { fmt } from "@/utils";
import { CourseTitle } from "@/components/shared/CourseCard";
import EnrollmentStatusIcon, { type StatusKind } from "./EnrollmentStatusIcon";
import DropCourseButton from "./DropCourseButton";
import SwapRow, { type SwapOption } from "./SwapRow";

type CardSection = SectionWithDetails & Partial<Pick<EnrolledCourseWithSections["sections"][number], "enrollment">>;

type CardCourse = Omit<CourseWithSections, "sections"> & {
    sections: CardSection[];
};

// Given for a card in the "Enrolled courses" list: adds the drop button and the swap buttons.
// courseSections = every section of this course in the session (the swap candidates).
type Manage = { courseSections: SectionWithDetails[] };

type StatusDetails = {
    kind: StatusKind;
    messages: string[];
};

// A section already in takes (the enrolled list) shows its own status; a cart section shows
// the latest verify/enroll result for it, if there is one.
function getStatusDetails(s: CardSection, check: SectionCheck | undefined): StatusDetails {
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

function unavailableReason(s: SectionWithDetails) {
    if (s.status === "canceled") return "Canceled";
    if (s.status === "closed") return "Closed";
    if (s.enrolledCount >= s.capacity) return "Full";
    return undefined;
}

// The other sections of the same component, as small serializable briefs.
function swapOptions(s: CardSection, courseSections: SectionWithDetails[]): SwapOption[] {
    return courseSections
        .filter((o) => o.component === s.component && o.sectionId !== s.sectionId)
        .toSorted((a, b) => a.sectionCode.localeCompare(b.sectionCode))
        .map((o) => ({
            sectionId: o.sectionId,
            title: fmt.sectionTitle(o),
            brief: `${fmt.timeSlot(o)} · ${fmt.instructors(o)}`,
            unavailable: unavailableReason(o),
        }));
}

const COLUMNS = 6;

function EnrollingSection({
    section: s,
    check,
    manage,
}: {
    section: CardSection;
    check?: SectionCheck;
    manage?: Manage;
}) {
    const { kind, messages } = getStatusDetails(s, check);

    const cells = (
        <>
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
        </>
    );

    if (!manage) {
        return <tr className={styles.row}>{cells}</tr>;
    }

    // Only an enrolled section can be swapped (not a waitlisted one), and only if there is
    // another section of the same component to swap to.
    const options = s.enrollment?.status === "enrolled" ? swapOptions(s, manage.courseSections) : [];

    if (options.length === 0) {
        return (
            <tr className={styles.row}>
                <td />
                {cells}
            </tr>
        );
    }

    return (
        <SwapRow sectionId={s.sectionId} options={options} columns={COLUMNS + 1}>
            {cells}
        </SwapRow>
    );
}

export default function EnrollingCourseCard({
    course: c,
    checks,
    manage,
}: {
    course: CardCourse;
    checks?: Record<number, SectionCheck>;
    manage?: Manage;
}) {
    const sections = c.sections.toSorted(
        (a, b) => a.component.localeCompare(b.component) || a.sectionCode.localeCompare(b.sectionCode),
    );

    return (
        <article className={styles.card}>
            <header className={styles.header}>
                <CourseTitle course={c} />
                {manage && <DropCourseButton courseId={c.courseId} />}
            </header>

            <table className={styles.table}>
                <thead className={styles.columns}>
                    <tr>
                        {manage && <th scope="col" aria-label="Actions" />}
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
                        <EnrollingSection key={s.sectionId} section={s} check={checks?.[s.sectionId]} manage={manage} />
                    ))}
                </tbody>
            </table>
        </article>
    );
}