import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { inCart } from "@/db/schema";
import type { SectionCheck } from "./types";
import { evaluateCourses, toCheck } from "./evaluate";
import { loadContext, loadEnrollmentTargets, lockCartSections } from "./load";
import { writeEnrolled, writeRequest, writeWaitlisted } from "./tx";

export type { CartResult } from "./types";

export async function verifyCart(studentId: string): Promise<SectionCheck[]> {
    return await db.transaction(
        async (tx) => {
            const targets = await loadEnrollmentTargets(tx, studentId);
            const ctx = await loadContext(tx, studentId, targets);
            const evaluations = evaluateCourses(targets, ctx);

            return targets.map((t, i) => toCheck(t, evaluations[i]));
        },
        { isolationLevel: "repeatable read", accessMode: "read only" },
    );
}

export async function enrollCart(studentId: string): Promise<SectionCheck[]> {
    return await db.transaction(async (tx) => {
        await lockCartSections(tx, studentId);

        const targets = await loadEnrollmentTargets(tx, studentId);
        const ctx = await loadContext(tx, studentId, targets);
        const evaluations = evaluateCourses(targets, ctx);

        const enrolledSectionIds: number[] = [];

        for (const [i, { section: s }] of targets.entries()) {
            const e = evaluations[i];

            if (e.status === "enrolled") {
                await writeEnrolled(tx, studentId, s.sectionId);
                await writeRequest(tx, studentId, s.sectionId, "approved");
                enrolledSectionIds.push(s.sectionId);
            } else if (e.status === "waitlisted") {
                e.waitlistPosition = await writeWaitlisted(tx, studentId, s.sectionId);
                await writeRequest(tx, studentId, s.sectionId, "waitlisted");
                enrolledSectionIds.push(s.sectionId);
            } else if (e.status === "pending" && !e.existingRequest) {
                // Stays in the cart until an admin decides
                await writeRequest(tx, studentId, s.sectionId, "pending");
            }
        }

        if (enrolledSectionIds.length > 0) {
            await tx
                .delete(inCart)
                .where(and(eq(inCart.studentId, studentId), inArray(inCart.sectionId, enrolledSectionIds)));
        }

        return targets.map((t, i) => toCheck(t, evaluations[i]));
    });
}