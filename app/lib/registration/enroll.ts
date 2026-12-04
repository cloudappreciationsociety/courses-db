import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { inCart } from "@/db/schema";
import type { SectionCheck } from "./types";
import { evaluateCourses, toCheck } from "./evaluate";
import { loadContext, loadEnrollmentTargets, lockCartSections } from "./load";
import { updateSectionStatus, writeEnrolled, writeEnrollRequest, writeWaitlisted } from "./tx";

export async function enrollCart(studentId: string): Promise<SectionCheck[]> {
    return await db.transaction(async (tx) => {
        await lockCartSections(tx, studentId);

        const targets = await loadEnrollmentTargets(tx, studentId);
        const ctx = await loadContext(tx, studentId, targets);
        const evaluations = evaluateCourses(targets, ctx);

        const enrolledSectionIds: number[] = [];

        for (const [i, { section: s }] of targets.entries()) {
            const e = evaluations[i];

            if (e.status === "blocked") {
                continue;
            }

            if (e.status === "enrolled") {
                await writeEnrolled(tx, studentId, s.sectionId);
                await writeEnrollRequest(tx, studentId, s.sectionId, "approved");
            } else if (e.status === "waitlisted") {
                e.waitlistPosition = await writeWaitlisted(tx, studentId, s.sectionId);
                await writeEnrollRequest(tx, studentId, s.sectionId, "waitlisted");
            } else if (e.status === "pending" && !e.existingRequest) {
                if (!e.existingRequest) {
                    await writeEnrollRequest(tx, studentId, s.sectionId, "pending");
                }
            }

            enrolledSectionIds.push(s.sectionId);
            await updateSectionStatus(tx, s.sectionId);
        }

        if (enrolledSectionIds.length > 0) {
            await tx
                .delete(inCart)
                .where(and(eq(inCart.studentId, studentId), inArray(inCart.sectionId, enrolledSectionIds)));
        }

        return targets.map((t, i) => toCheck(t, evaluations[i]));
    });
}