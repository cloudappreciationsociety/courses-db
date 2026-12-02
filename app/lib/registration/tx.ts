import { and, eq, sql } from "drizzle-orm";
import { registrationRequest, section, takes } from "@/db/schema";
import type { Tx } from "./types";

export async function writeEnrolled(tx: Tx, studentId: string, sectionId: number) {
    await tx
        .insert(takes)
        .values({ studentId, sectionId, status: "enrolled", waitlistPosition: null, grade: null })
        .onConflictDoUpdate({
            target: [takes.studentId, takes.sectionId],
            set: { status: "enrolled", waitlistPosition: null, grade: null },
        });

    // Update section status
    await tx
        .update(section)
        .set({
            enrolledCount: sql`${section.enrolledCount} + 1`,
            status: sql`CASE WHEN ${section.enrolledCount} + 1 >= ${section.capacity} THEN 'waitlist' ELSE 'open' END`,
        })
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

export async function writeRequest(
    tx: Tx,
    studentId: string,
    sectionId: number,
    status: "approved" | "waitlisted" | "pending",
) {
    await tx
        .insert(registrationRequest)
        .values({ studentId, requestType: "enroll", addSectionId: sectionId, status });
}