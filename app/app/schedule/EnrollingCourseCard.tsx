import type { CourseWithSections, SectionWithDetails, EnrolledSectionWithDetails } from "@/lib/queries";
import type { SectionCheck } from "@/lib/registration/types";
import CourseTitle from "@/components/course/CourseTitle";
import SectionBrief from "@/components/section/SectionBrief";
import SectionStatus from "@/components/section/SectionStatus";
import ui from "@/components/ui/ui.module.css";
import { cmp, cx, fmt } from "@/utils";
import DropCourseButton from "./DropCourseButton";
import EnrollmentStatusIcon from "./EnrollmentStatusIcon";
import SwapRow, { type SwapOption } from "./SwapRow";
import styles from "./EnrollingCourseCard.module.css";

type CardSection = SectionWithDetails & Partial<Pick<EnrolledSectionWithDetails, "enrollment">>;
type CardCourse = Omit<CourseWithSections, "sections"> & { sections: CardSection[] };

// Given for a card in the "Enrolled courses" list: adds the drop and swap buttons
// courseSections = every section of this course in the session (the swap candidates)
type Manage = { courseSections: SectionWithDetails[] };

const COLUMNS = ["Section", "Instructor", "Location", "Time", "Class Status", "Enrollment Status"];

export type StatusKind = "enrolled" | "waitlisted" | "pending" | "blocked" | "unchecked";

export type StatusDetails = {
    kind: StatusKind;
    messages: string[];
};

// Summarize the latest verify/enroll result for it, if there is one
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

// Why a section cannot be swapped into, or undefined if it can
function unavailableReason(s: SectionWithDetails) {
    if (s.status === "canceled") {
        return "Canceled";
    }
    if (s.status === "closed") {
        return "Closed";
    }
    if (s.enrolledCount >= s.capacity) {
        return "Full";
    }
    return undefined;
}


// Get the other sections of the same component
function swapOptions(s: CardSection, courseSections: SectionWithDetails[]): SwapOption[] {
    return courseSections
        .filter((o) => o.component === s.component && o.sectionId !== s.sectionId)
        .toSorted(cmp.section)
        .map((o) => ({
            sectionId: o.sectionId,
            brief: <SectionBrief section={o} fields={["title", "time", "instructors"]} />,
            unavailable: unavailableReason(o),
        }));
}

function EnrollingSection({ section: s, check, manage }: { section: CardSection; check?: SectionCheck; manage?: Manage }) {
    const { kind, messages } = getStatusDetails(s, check);

    const cells = (
        <>
            <th scope="row" className={styles.name}>
                {fmt.sectionTitle(s)}
            </th>
            <td>{fmt.instructors(s)}</td>
            <td>{fmt.location(s)}</td>
            <td>{fmt.timeSlot(s)}</td>
            <td>
                <SectionStatus section={s} />
            </td>
            <td>
                <EnrollmentStatusIcon kind={kind} messages={messages} />
            </td>
        </>
    );

    if (!manage) {
        return <tr className={styles.row}>{cells}</tr>;
    }

    // Only an enrolled section can be swapped and only if there is another section of the same component to swap to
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
        <SwapRow sectionId={s.sectionId} options={options} columns={COLUMNS.length + 1}>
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
    return (
        <article className={cx(ui.card, styles.card)}>
            <header className={styles.header}>
                <CourseTitle course={c} />
                {manage && <DropCourseButton courseId={c.courseId} />}
            </header>

            <table className={styles.table}>
                <thead>
                    <tr className={ui.eyebrow}>
                        {manage && <th scope="col" aria-label="Actions" />}
                        {COLUMNS.map((name) => (
                            <th key={name} scope="col">
                                {name}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {c.sections.toSorted(cmp.section).map((s) => (
                        <EnrollingSection key={s.sectionId} section={s} check={checks?.[s.sectionId]} manage={manage} />
                    ))}
                </tbody>
            </table>
        </article>
    );
}