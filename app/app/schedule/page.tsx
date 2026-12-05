import { Suspense } from "react";
import { requireStudentId } from "@/lib/dal";
import * as queries from "@/lib/queries";
import * as requests from "@/lib/requests";
import Page from "@/components/layout/Page";
import PageSection from "@/components/layout/PageSection";
import ui from "@/components/ui/ui.module.css";
import CartPanel from "./CartPanel";
import EnrollingCourseCard from "./EnrollingCourseCard";
import RequestCard from "./RequestCard";
import SessionTabs from "./SessionTabs";
import TakenCourseCard from "./TakenCourseCard";
import styles from "./page.module.css";

type SearchParams = { session?: string };

// "3 courses · 10 credits"
function courseSummary(courses: queries.EnrolledCourseWithSections[]) {
    const credits = courses
        .filter((c) => c.sections.some((s) => s.enrollment.status === "enrolled" || s.enrollment.status === "completed"))
        .reduce((total, c) => total + Number(c.credits), 0);

    return `${courses.length} ${courses.length === 1 ? "course" : "courses"} · ${credits} credits`;
}

function LoadingSchedule() {
    return <p className={ui.muted}>Loading schedule...</p>;
}

async function SessionSchedule({
    studentId,
    sessionId,
    isEnrolling,
}: {
    studentId: string;
    sessionId: string;
    isEnrolling: boolean;
}) {
    const [courses, cartCourses, courseRequests] = await Promise.all([
        queries.coursesTakenAtSession(studentId, sessionId),
        isEnrolling ? queries.cart(studentId) : Promise.resolve([]),
        requests.requestsOfStudent(studentId, sessionId),
    ]);

    // Swap candidates: every section of the enrolled courses in this session.
    const courseSections = isEnrolling
        ? await queries.sectionsOfCourses(courses.map((c) => c.courseId), sessionId)
        : [];

    return (
        <>
            {/* Past sessions: grades, compact cards. */}
            {!isEnrolling && courses.length > 0 && (
                <PageSection title="Courses" summary={courseSummary(courses)}>
                    <ul className={styles.takenGrid}>
                        {courses.map((c) => (
                            <TakenCourseCard key={c.courseId} course={c} />
                        ))}
                    </ul>
                </PageSection>
            )}

            {/* The session being enrolled in: the cart, then what the student is in or waiting for. */}
            {isEnrolling && (
                <>
                    <PageSection title="Shopping cart">
                        <CartPanel cartCourses={cartCourses} />
                    </PageSection>

                    {courses.length > 0 && (
                        <PageSection title="Enrolled courses" summary={courseSummary(courses)}>
                            {courses.map((c) => (
                                <EnrollingCourseCard
                                    key={c.courseId}
                                    course={c}
                                    manage={{ courseSections: courseSections.filter((s) => s.courseId === c.courseId) }}
                                />
                            ))}
                        </PageSection>
                    )}
                </>
            )}

            {courseRequests.length > 0 && (
                <PageSection title="Requests">
                    {courseRequests.map((r) => (
                        <RequestCard key={r.key} request={r} />
                    ))}
                </PageSection>
            )}
        </>
    );
}

async function ScheduleContent({ searchParamsPromise }: { searchParamsPromise: Promise<SearchParams> }) {
    const studentId = await requireStudentId();
    const { session } = await searchParamsPromise;

    const sessions = await queries.sessionsTaken(studentId);
    // Default to the session being enrolled in (the first tab).
    const selected = sessions.find((t) => t.sessionId === session) ?? sessions[0];

    if (!selected) {
        return <p className={ui.muted}>No schedules found.</p>;
    }

    return (
        <>
            <SessionTabs sessions={sessions} selectedId={selected.sessionId} />

            <Suspense key={selected.sessionId} fallback={<LoadingSchedule />}>
                <SessionSchedule
                    studentId={studentId}
                    sessionId={selected.sessionId}
                    isEnrolling={sessions[0] === selected}
                />
            </Suspense>
        </>
    );
}

export default function SchedulePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    return (
        <Page title="My Schedule" narrow>
            <Suspense fallback={<LoadingSchedule />}>
                <ScheduleContent searchParamsPromise={searchParams} />
            </Suspense>
        </Page>
    );
}
