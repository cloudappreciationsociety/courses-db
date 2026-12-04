import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { section, takes } from "@/db/schema";
import { enrollingSession } from "./enrollingSession";
import { RegistrationError } from "./types";
import {
    promoteWaitlist,
    updateSectionStatus,
    writeDropRequest,
    writeDroppedEnrolled,
    writeDroppedWaitlisted,
} from "./tx";

export async function dropCourse(studentId: string, courseId: string): Promise<void> {
    await db.transaction(async (tx) => {
        const [{ sessionId }] = await enrollingSession(tx);

        // Lock the course's sections
        await tx
            .select({ sectionId: section.sectionId })
            .from(section)
            .where(and(eq(section.courseId, courseId), eq(section.sessionId, sessionId)))
            .orderBy(asc(section.sectionId))
            .for("update");

        const toDrop = await tx
            .select({
                sectionId: takes.sectionId,
                status: takes.status,
                waitlistPosition: takes.waitlistPosition
            })
            .from(takes)
            .innerJoin(section, eq(takes.sectionId, section.sectionId))
            .where(and(
                eq(takes.studentId, studentId),
                eq(section.courseId, courseId),
                eq(section.sessionId, sessionId),
                inArray(takes.status, ["enrolled", "waitlisted"])
            ));

        if (toDrop.length <= 0) {
            throw new RegistrationError("Unable to drop any courses.");
        }

        for (const s of toDrop) {
            if (s.status === "enrolled") {
                await writeDroppedEnrolled(tx, studentId, s.sectionId);
                await promoteWaitlist(tx, s.sectionId);
            } else if (s.status === "waitlisted") {
                await writeDroppedWaitlisted(tx, studentId, s.sectionId, s.waitlistPosition ?? 0);
            }

            await updateSectionStatus(tx, s.sectionId);
            await writeDropRequest(tx, studentId, s.sectionId);
        }
    });
}