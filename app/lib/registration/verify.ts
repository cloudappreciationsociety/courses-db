import { db } from "@/db";
import type { SectionCheck } from "./types";
import { evaluateCourses, toCheck } from "./evaluate";
import { loadContext, loadEnrollmentTargets } from "./load";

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