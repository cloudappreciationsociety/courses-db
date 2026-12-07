import { and, asc, eq, getTableColumns, inArray, ne } from "drizzle-orm";
import {
    course,
    gradeScale,
    inCart,
    prerequisite,
    registrationRequest,
    section,
    student,
    takes,
} from "@/db/schema";
import { enrollingSession } from "./enrollingSession";
import { buildTree, type Attempts, type GradePoints, type PrereqNode } from "@/lib/prereqs";
import type { Tx } from "./types";

// Get the courses and sections in which we're enrolling
export async function loadEnrollmentTargets(tx: Tx, studentId: string) {
    return await tx
        .select({
            section: getTableColumns(section),
            course: getTableColumns(course)
        })
        .from(inCart)
        .innerJoin(section, eq(section.sectionId, inCart.sectionId))
        .innerJoin(course, eq(course.courseId, section.courseId))
        .where(eq(inCart.studentId, studentId))
        // Sorted so each course's sections are next to each other and runs are deterministic
        .orderBy(asc(section.courseId), asc(section.component), asc(section.sectionCode));
}

// The same rows as loadTargets, for an explicit list of sections instead of the cart.
export async function loadEnrollmentTargetsByIds(tx: Tx, sectionIds: number[]) {
    return await tx
        .select({ section: getTableColumns(section), course: getTableColumns(course) })
        .from(section)
        .innerJoin(course, eq(course.courseId, section.courseId))
        .where(inArray(section.sectionId, sectionIds))
        .orderBy(asc(section.courseId), asc(section.component), asc(section.sectionCode));
}

export type Target = Awaited<ReturnType<typeof loadEnrollmentTargets>>[number];

// Get all sections taken by us
export async function loadTakenSections(tx: Tx, studentId: string) {
    return await tx
        .select({
            status: takes.status,
            grade: takes.grade,
            section: getTableColumns(section),
            course: getTableColumns(course),
            waitlistPosition: takes.waitlistPosition
        })
        .from(takes)
        .innerJoin(section, eq(section.sectionId, takes.sectionId))
        .innerJoin(course, eq(course.courseId, section.courseId))
        .where(eq(takes.studentId, studentId));
}

export type HistoryRow = Awaited<ReturnType<typeof loadTakenSections>>[number];

// Locks the carted sections so seat counts cannot change underneath us
export async function lockCartSections(tx: Tx, studentId: string) {
    const inMyCart = tx
        .select({ sectionId: inCart.sectionId })
        .from(inCart)
        .where(eq(inCart.studentId, studentId));

    await tx
        .select({ sectionId: section.sectionId })
        .from(section)
        .where(inArray(section.sectionId, inMyCart))
        .orderBy(asc(section.sectionId))
        .for("update");
}

export type Ctx = {
    careerLevel: string; // "grad" or "undergrad"
    enrollingSessionId: string;
    points: GradePoints;
    attempts: Attempts; // Grades in taken courses
    prereqTrees: Map<string, PrereqNode | null>; // Prereqs for all courses we're enrolling in
    history: HistoryRow[];
    pendingSectionIds: Set<number>; // Section IDs we've requested department consent
    componentsOffered: Map<string, Set<string>>; // courseId -> components it offers this session (lecture, laboratory, ...)
};

export async function loadContext(tx: Tx, studentId: string, targets: Target[]): Promise<Ctx> {
    const [me] = await tx
        .select({ careerLevel: student.careerLevel })
        .from(student)
        .where(eq(student.universityId, studentId))
        .limit(1);

    // Get the newest session
    const [newest] = await enrollingSession(tx);

    const grades = await tx.select().from(gradeScale);
    const points: GradePoints = new Map(
        grades.map((g) => [g.grade, g.gradePoints === null ? null : Number(g.gradePoints)]),
    );

    const history = await loadTakenSections(tx, studentId);

    // Completed attempts per course, for prerequisites
    const attempts: Attempts = new Map();
    for (const h of history) {
        if (h.status !== "completed") {
            continue;
        }

        const list = attempts.get(h.section.courseId) ?? [];
        list.push({
            grade: h.grade,
            points: h.grade ? (points.get(h.grade) ?? null) : null
        });
        attempts.set(h.section.courseId, list);
    }

    const pending = await tx
        .select({ sectionId: registrationRequest.addSectionId })
        .from(registrationRequest)
        .where(
            and(
                eq(registrationRequest.studentId, studentId),
                eq(registrationRequest.status, "pending"),
                eq(registrationRequest.requestType, "enroll"),
            ),
        );

    // Prerequisite trees for every carted course
    const courseIds = [...new Set(targets.map((t) => t.course.courseId))];
    const rows =
        courseIds.length > 0
            ? await tx.select().from(prerequisite).where(inArray(prerequisite.courseId, courseIds))
            : [];
    const prereqTrees = new Map<string, PrereqNode | null>(
        courseIds.map((id) => [id, buildTree(rows.filter((r) => r.courseId === id))]),
    );

    // The components each carted course offers this session (canceled sections do not count)
    const offered =
        courseIds.length > 0 && newest
            ? await tx
                .selectDistinct({ courseId: section.courseId, component: section.component })
                .from(section)
                .where(
                    and(
                        inArray(section.courseId, courseIds),
                        eq(section.sessionId, newest.sessionId),
                        ne(section.status, "canceled"),
                    ),
                )
            : [];
    const componentsOffered = new Map<string, Set<string>>();
    for (const { courseId, component } of offered) {
        componentsOffered.set(courseId, (componentsOffered.get(courseId) ?? new Set()).add(component));
    }

    return {
        careerLevel: me.careerLevel,
        enrollingSessionId: newest?.sessionId ?? "",
        points,
        attempts,
        prereqTrees,
        history,
        pendingSectionIds: new Set(pending.flatMap((p) => (p.sectionId === null ? [] : [p.sectionId]))),
        componentsOffered,
    };
}