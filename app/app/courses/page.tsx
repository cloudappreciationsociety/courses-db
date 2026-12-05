import { Suspense } from "react";
import { verifySession } from "@/lib/dal";
import * as queries from "@/lib/queries";
import { buildTree } from "@/lib/prereqs";
import type { Day, TimeString } from "@/types";
import Page from "@/components/layout/Page";
import ui from "@/components/ui/ui.module.css";
import CartSidebar from "./CartSidebar";
import CourseCard from "./CourseCard";
import CourseSearch from "./CourseSearch";
import styles from "./page.module.css";

type SearchParams = {
    keywordQuery?: string;
    session?: string;
    startsAfter?: TimeString;
    endsBefore?: TimeString;
    days?: Day[];
};

function getDefaultSessionId(sessions: queries.Session[]) {
    const today = new Date().toISOString().slice(0, 10);
    const upcoming = sessions.find((s) => s.endDate >= today);

    return upcoming?.sessionId ?? sessions[0]?.sessionId ?? "";
}

async function normalizeSearchParams(searchParamsPromise: Promise<SearchParams>) {
    const searchParams = await searchParamsPromise;

    return {
        keywordQuery: searchParams.keywordQuery ?? "",
        session: searchParams.session ?? getDefaultSessionId(await queries.allSessions()),
    };
}

async function CourseList({ searchParamsPromise }: { searchParamsPromise: Promise<SearchParams> }) {
    const { keywordQuery, session } = await normalizeSearchParams(searchParamsPromise);
    const courses = (await queries.courses(keywordQuery, session)).filter((c) => c.sections.length > 0);

    if (courses.length === 0) {
        return <p className={ui.muted}>No courses found.</p>;
    }

    // Each course's prerequisite tree, from one query for the whole page.
    const prereqRows = await queries.prereqsOfCourses(courses.map((c) => c.courseId));
    const prerequisitesOf = (courseId: string) => buildTree(prereqRows.filter((r) => r.courseId === courseId));

    return courses.map((c) => <CourseCard key={c.courseId} course={c} prerequisites={prerequisitesOf(c.courseId)} />);
}

async function Cart() {
    const auth = await verifySession();

    // Only students have a cart.
    if (auth.role !== "student") {
        return null;
    }

    return <CartSidebar courses={await queries.cart(auth.universityId!)} />;
}

export default function CoursesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
    return (
        <Page title="Course Catalog">
            <div className={styles.columns}>
                <aside className={styles.side}>
                    <Suspense>
                        <CourseSearch />
                    </Suspense>

                    <Suspense fallback={<p className={ui.muted}>Loading cart...</p>}>
                        <Cart />
                    </Suspense>
                </aside>

                <div className={styles.list}>
                    <Suspense fallback={<p className={ui.muted}>Loading courses...</p>}>
                        <CourseList searchParamsPromise={searchParams} />
                    </Suspense>
                </div>
            </div>
        </Page>
    );
}