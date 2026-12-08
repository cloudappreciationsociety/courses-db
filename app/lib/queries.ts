import { db } from "@/db";
import { or, and, eq, inArray, asc, desc, ilike, ne, type SQL } from "drizzle-orm";
import {
    appUser,
    building,
    classroom,
    session,
    course,
    subject,
    inCart,
    section,
    takes,
    teaches,
    prerequisite,
} from "@/db/schema";

async function userFromNetId(netId: string) {
    return await db.select().from(appUser).where(eq(appUser.netId, netId)).limit(1);
}

async function userFromUniversityId(universityId: string) {
    return await db.select().from(appUser).where(eq(appUser.universityId, universityId)).limit(1);
}

// Returns all sessions, sorted by recency.
async function allSessions() {
    return await db.select().from(session).orderBy(desc(session.startDate));
}

export type Session = Awaited<ReturnType<typeof allSessions>>[number];

type Section = typeof section.$inferSelect;
type Course = typeof course.$inferSelect;
type Subject = typeof subject.$inferSelect;
type Classroom = typeof classroom.$inferSelect;
type Building = typeof building.$inferSelect;
type Teaches = typeof teaches.$inferSelect;

// Section joined with classroom (and its building) and instructors (only names)
export type SectionWithDetails = Section & {
    classroom: (Classroom & { building: Building }) | null;
    teaches: (Teaches & { appUser: { firstName: string; lastName: string } })[];
};

// Course joined with subject and sections
export type CourseWithSections = Course & {
    subject: Subject;
    sections: SectionWithDetails[];
};

async function sectionsWithDetails(where: SQL | undefined, orderBy: SQL[] = [asc(section.sectionId)]) {
    const rows = await db
        .select({
            section,
            classroom,
            building,
            teaches,
            instructor: { firstName: appUser.firstName, lastName: appUser.lastName },
        })
        .from(section)
        .leftJoin(
            classroom,
            and(eq(classroom.buildingId, section.buildingId), eq(classroom.roomNumber, section.roomNumber)),
        )
        .leftJoin(building, eq(building.buildingId, classroom.buildingId))
        .leftJoin(teaches, eq(teaches.sectionId, section.sectionId))
        .leftJoin(appUser, eq(appUser.universityId, teaches.instructorId))
        .where(where)
        .orderBy(...orderBy, asc(teaches.instructorId));

    const bySection = new Map<number, SectionWithDetails>();

    for (const r of rows) {
        let s = bySection.get(r.section.sectionId);
        if (!s) {
            s = {
                ...r.section,
                classroom: r.classroom && r.building ? { ...r.classroom, building: r.building } : null,
                teaches: [],
            };
            bySection.set(s.sectionId, s);
        }
        if (r.teaches && r.instructor) {
            s.teaches.push({ ...r.teaches, appUser: r.instructor });
        }
    }

    return [...bySection.values()]; // Map keeps the query's order
}

// Courses (with subject) by id, sorted by course id, each holding its sections from `sections`
async function coursesWithSections<S extends SectionWithDetails>(
    courseIds: string[],
    sections: S[],
): Promise<(Course & { subject: Subject; sections: S[] })[]> {
    if (courseIds.length === 0) {
        return [];
    }

    const rows = await db
        .select({ course, subject })
        .from(course)
        .innerJoin(subject, eq(subject.subjectId, course.subjectId))
        .where(inArray(course.courseId, courseIds))
        .orderBy(asc(course.courseId));

    return rows.map((r) => ({
        ...r.course,
        subject: r.subject,
        sections: sections.filter((s) => s.courseId === r.course.courseId),
    }));
}

// Main course catalog search query
async function courses(keywordQuery: string, sessionId: string): Promise<CourseWithSections[]> {
    const matches = await db
        .select({ courseId: course.courseId })
        .from(course)
        .where(
            keywordQuery
                ? or(
                    ilike(course.title, `%${keywordQuery}%`),
                    ilike(course.courseId, `%${keywordQuery}%`),
                    ilike(course.description, `%${keywordQuery}%`),
                )
                : undefined,
        );
    const courseIds = matches.map((m) => m.courseId);
    if (courseIds.length === 0) {
        return [];
    }

    const sections = await sectionsWithDetails(
        and(inArray(section.courseId, courseIds), eq(section.sessionId, sessionId)),
        [asc(section.component), asc(section.sectionCode)],
    );

    return coursesWithSections(courseIds, sections);
}

// The courses in a student's cart, each holding only its carted sections.
async function cart(universityId: string): Promise<CourseWithSections[]> {
    const sectionIdsInCart = db
        .select({ sectionId: inCart.sectionId })
        .from(inCart)
        .where(eq(inCart.studentId, universityId));

    const sections = await sectionsWithDetails(inArray(section.sectionId, sectionIdsInCart));

    return coursesWithSections([...new Set(sections.map((s) => s.courseId))], sections);
}

// Returns an array of all sessions that we've either taken or are enrolling for.
// The one we're presently enrolling for is the first element
async function sessionsTaken(universityId: string) {
    const sessions = await allSessions();
    const enrollingId = sessions[0]?.sessionId;

    const rows = await db
        .selectDistinct({ sessionId: section.sessionId })
        .from(takes)
        .innerJoin(section, eq(section.sectionId, takes.sectionId))
        .where(eq(takes.studentId, universityId));

    const enrolledSessions = new Set(rows.map((r) => r.sessionId));

    return sessions
        .filter((s) => s.sessionId === enrollingId || enrolledSessions.has(s.sessionId));
}

// The courses a student took (or is taking) in a session, each section carrying the
// student's own enrollment record. Dropped sections are left out.
async function coursesTakenAtSession(universityId: string, sessionId: string) {
    const records = await db
        .select({
            sectionId: takes.sectionId,
            status: takes.status,
            waitlistPosition: takes.waitlistPosition,
            grade: takes.grade,
        })
        .from(takes)
        .innerJoin(section, eq(section.sectionId, takes.sectionId))
        .where(and(
            eq(takes.studentId, universityId),
            eq(section.sessionId, sessionId),
            ne(takes.status, "dropped"),
        ));
    if (records.length === 0) return [];

    const enrollmentOf = new Map(records.map(({ sectionId, ...enrollment }) => [sectionId, enrollment]));

    const sections = (await sectionsWithDetails(inArray(section.sectionId, [...enrollmentOf.keys()]))).map((s) => ({
        ...s,
        enrollment: enrollmentOf.get(s.sectionId)!,
    }));

    return coursesWithSections([...new Set(sections.map((s) => s.courseId))], sections);
}

export type EnrolledCourseWithSections = Awaited<ReturnType<typeof coursesTakenAtSession>>[number];
export type EnrolledSectionWithDetails = EnrolledCourseWithSections["sections"][number];

// Prerequisite rows of several courses
async function prereqsOfCourses(courseIds: string[]) {
    if (courseIds.length === 0) {
        return [];
    }

    return await db.select().from(prerequisite).where(inArray(prerequisite.courseId, courseIds));
}

export type Prereq = Awaited<ReturnType<typeof prereqsOfCourses>>[number];

// Every section of the given course in a session (for swap candidates).
async function sectionsOfCourses(courseIds: string[], sessionId: string) {
    if (courseIds.length === 0) {
        return [];
    }

    return await sectionsWithDetails(and(inArray(section.courseId, courseIds), eq(section.sessionId, sessionId)));
}

async function sectionsByIds(sectionIds: number[]) {
    if (sectionIds.length === 0) {
        return [];
    }

    return await sectionsWithDetails(inArray(section.sectionId, sectionIds));
}

export {
    userFromNetId,
    userFromUniversityId,
    allSessions,
    courses,
    cart,
    sessionsTaken,
    coursesTakenAtSession,
    prereqsOfCourses,
    sectionsOfCourses,
    sectionsByIds
};