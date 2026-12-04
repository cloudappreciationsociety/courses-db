import { Suspense } from "react";
import { requireStudentId } from "@/lib/dal";
import * as queries from "@/lib/queries";
import Topbar from "@/components/topbar/Topbar";
import SessionTabs from "./SessionTabs";
import styles from "./page.module.css";
import TakenCourseCard from "./TakenCourseCard";
import EnrollingCourseCard from "./EnrollingCourseCard";
import Cart from "./Cart";
import RequestCard from "./RequestCard";
import * as requests from "@/lib/requests";

type SearchParams = { session?: string };

// Credits count once per course, and only for courses the student is in (not waitlisted or in the cart).
function totalCredits(courses: queries.EnrolledCourseWithSections[]) {
    return courses
        .filter((c) =>
            c.sections.some((s) => s.enrollment.status === "enrolled" || s.enrollment.status === "completed"),
        )
        .reduce((total, c) => total + Number(c.credits), 0);
}

function LoadingSession() {
    return <p className={styles.muted}>Loading schedule...</p>;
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
                <section className={styles.block}>
                    <header className={styles.blockHeader}>
                        <h2 className={styles.blockTitle}>Courses</h2>
                        <span className={styles.summary}>
                            {courses.length} {courses.length === 1 ? "course" : "courses"} · {totalCredits(courses)} credits
                        </span>
                    </header>
                    <div className={styles.courses}>
                        {courses.map((c) => (
                            <TakenCourseCard key={c.courseId} course={c} />
                        ))}
                    </div>
                </section>
            )}

            {/* Newest session: the cart, then what the student is already enrolled in or waitlisted for. */}
            {isEnrolling && (
                <>
                    <section className={styles.block}>
                        <header className={styles.blockHeader}>
                            <h2 className={styles.blockTitle}>Shopping cart</h2>
                        </header>
                        <Cart cartCourses={cartCourses} />
                    </section>

                    {courses.length > 0 && (
                        <section className={styles.block}>
                            <header className={styles.blockHeader}>
                                <h2 className={styles.blockTitle}>Enrolled courses</h2>
                                <span className={styles.summary}>
                                    {courses.length} {courses.length === 1 ? "course" : "courses"} · {totalCredits(courses)} credits
                                </span>
                            </header>
                            {courses.map((c) => (
                                <EnrollingCourseCard
                                    key={c.courseId}
                                    course={c}
                                    manage={{ courseSections: courseSections.filter((s) => s.courseId === c.courseId) }}
                                />
                            ))}
                        </section>
                    )}
                </>
            )}

            {courseRequests.length > 0 && (
                <section className={styles.block}>
                    <header className={styles.blockHeader}>
                        <h2 className={styles.blockTitle}>Requests</h2>
                    </header>
                    {courseRequests.map((g) => (
                        <RequestCard key={g.key} request={g} />
                    ))}
                </section>
            )}
        </>
    );
}

async function ScheduleContent({ searchParamsPromise }: { searchParamsPromise: Promise<SearchParams> }) {
    const studentId = await requireStudentId(); // students only; admins are sent back to the catalog
    const { session } = await searchParamsPromise;

    const sessions = await queries.sessionsTaken(studentId);
    // Default to the shopping session (the first tab).
    const selected = sessions.find((t) => t.sessionId === session) ?? sessions[0];

    if (!selected) {
        return <p>No schedules found.</p>;
    }

    return (
        <>
            <SessionTabs sessions={sessions} selectedId={selected.sessionId} />

            <Suspense key={selected.sessionId} fallback={<LoadingSession />}>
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
        <main className={styles.page}>
            <Topbar />

            <div className={styles.mainContent}>
                <h1 className={styles.title}>My Schedule</h1>

                <Suspense fallback={<LoadingSession />}>
                    <ScheduleContent searchParamsPromise={searchParams} />
                </Suspense>
            </div>
        </main>
    );
}