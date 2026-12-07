import { and, eq, gt, sql, asc, inArray } from "drizzle-orm";
import { registrationRequest, section, takes } from "@/db/schema";
import type { Tx } from "./types";

export async function updateSectionStatus(tx: Tx, sectionId: number) {
    await tx
        .update(section)
        .set({
            status: sql`CASE WHEN ${section.waitlistCount} > 0 OR ${section.enrolledCount} >= ${section.capacity} THEN 'waitlist' ELSE 'open' END`,
        })
        .where(and(eq(section.sectionId, sectionId), inArray(section.status, ["open", "waitlist"])));
}

export async function writeEnrolled(tx: Tx, studentId: string, sectionId: number) {
    await tx
        .insert(takes)
        .values({ studentId, sectionId, status: "enrolled", waitlistPosition: null, grade: null })
        .onConflictDoUpdate({
            target: [takes.studentId, takes.sectionId],
            set: { status: "enrolled", waitlistPosition: null, grade: null },
        });

    await tx
        .update(section)
        .set({ enrolledCount: sql`${section.enrolledCount} + 1` })
        .where(eq(section.sectionId, sectionId));
}

// Returns the position the student was given
export async function writeWaitlisted(tx: Tx, studentId: string, sectionId: number) {
    const [{ lastWaitlistedPosition }] = await tx
        .select({ lastWaitlistedPosition: sql<number>`coalesce(max(${takes.waitlistPosition}), 0)` })
        .from(takes)
        .where(and(eq(takes.sectionId, sectionId), eq(takes.status, "waitlisted")));

    const position = Number(lastWaitlistedPosition) + 1;

    await tx
        .insert(takes)
        .values({ studentId, sectionId, status: "waitlisted", waitlistPosition: position, grade: null })
        .onConflictDoUpdate({
            target: [takes.studentId, takes.sectionId],
            set: { status: "waitlisted", waitlistPosition: position, grade: null },
        });

    await tx
        .update(section)
        .set({ waitlistCount: sql`${section.waitlistCount} + 1`, status: "waitlist" })
        .where(eq(section.sectionId, sectionId));

    return position;
}

export async function writeDroppedEnrolled(tx: Tx, studentId: string, sectionId: number) {
    await tx
        .update(takes)
        .set({ status: "dropped", waitlistPosition: null })
        .where(and(eq(takes.studentId, studentId), eq(takes.sectionId, sectionId)));

    await tx
        .update(section)
        .set({ enrolledCount: sql`${section.enrolledCount} - 1` })
        .where(eq(section.sectionId, sectionId));
}

// Everyone behind the student moves up one place
export async function writeDroppedWaitlisted(tx: Tx, studentId: string, sectionId: number, position: number) {
    await tx
        .update(takes)
        .set({ status: "dropped", waitlistPosition: null })
        .where(and(eq(takes.studentId, studentId), eq(takes.sectionId, sectionId)));

    await tx
        .update(takes)
        .set({ waitlistPosition: sql`${takes.waitlistPosition} - 1` })
        .where(
            and(
                eq(takes.sectionId, sectionId),
                eq(takes.status, "waitlisted"),
                gt(takes.waitlistPosition, position),
            ),
        );

    await tx
        .update(section)
        .set({ waitlistCount: sql`${section.waitlistCount} - 1` })
        .where(eq(section.sectionId, sectionId));
}

export async function promoteWaitlist(tx: Tx, sectionId: number) {
    const [{ capacity, enrolledCount }] = await tx
        .select({ capacity: section.capacity, enrolledCount: section.enrolledCount })
        .from(section)
        .where(eq(section.sectionId, sectionId));

    const freeSeats = capacity - enrolledCount;
    for (let i = 0; i < freeSeats; ++i) {
        const [next] = await tx
            .select({ studentId: takes.studentId })
            .from(takes)
            .where(and(eq(takes.status, "waitlisted"), eq(takes.sectionId, sectionId)))
            .orderBy(asc(takes.waitlistPosition))
            .limit(1);

        // Reached end of waitlist
        if (!next) {
            break;
        }

        await tx
            .update(takes)
            .set({ status: "enrolled", waitlistPosition: null })
            .where(and(eq(takes.studentId, next.studentId), eq(takes.sectionId, sectionId)));

        await tx
            .update(takes)
            .set({ waitlistPosition: sql`${takes.waitlistPosition} - 1` })
            .where(and(eq(takes.status, "waitlisted"), eq(takes.sectionId, sectionId)));

        await tx
            .update(section)
            .set({
                enrolledCount: sql`${section.enrolledCount} + 1`,
                waitlistCount: sql`${section.waitlistCount} - 1`
            })
            .where(eq(section.sectionId, sectionId));
    }
}

export async function writeEnrollRequest(
    tx: Tx,
    studentId: string,
    sectionId: number,
    status: "approved" | "waitlisted" | "pending",
) {
    await tx
        .insert(registrationRequest)
        .values({
            studentId,
            requestType: "enroll",
            addSectionId: sectionId,
            status
        });
}

export async function writeDropRequest(tx: Tx, studentId: string, sectionId: number) {
    await tx
        .insert(registrationRequest)
        .values({
            studentId,
            requestType: "drop",
            dropSectionId: sectionId,
            status: "approved"
        });
}

export async function writeSwapRequest(tx: Tx, studentId: string, fromSectionId: number, toSectionId: number) {
    await tx.insert(registrationRequest).values({
        studentId,
        requestType: "swap",
        dropSectionId: fromSectionId,
        addSectionId: toSectionId,
        status: "approved",
    });
}