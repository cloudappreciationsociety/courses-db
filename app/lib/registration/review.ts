import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { registrationRequest, section } from "@/db/schema";
import { evaluateCourses } from "./evaluate";
import { RegistrationError, type Tx } from "./types";
import { loadContext, loadEnrollmentTargetsByIds } from "./load";
import { updateSectionStatus, writeEnrolled, writeWaitlisted } from "./tx";

type Decision = "approve" | "deny";

// For one course, requestIds contains requested section IDs for that course
export async function reviewRequests(
    adminId: string,
    requestIds: number[],
    decision: Decision,
    note: string,
): Promise<void> {
    await db.transaction(async (tx) => {
        const requests = await tx
            .select()
            .from(registrationRequest)
            .where(
                and(
                    inArray(registrationRequest.requestId, requestIds),
                    eq(registrationRequest.status, "pending"),
                    eq(registrationRequest.requestType, "enroll"),
                ),
            )
            .orderBy(asc(registrationRequest.requestId))
            .for("update");

        if (requests.length === 0 || requests.length !== requestIds.length) {
            throw new RegistrationError("This request has already been reviewed.");
        }

        const studentId = requests[0].studentId;
        if (requests.some((r) => r.studentId !== studentId || r.addSectionId === null)) {
            throw new RegistrationError("Invalid request.");
        }

        const sectionIds = requests.map((r) => r.addSectionId!);
        const requestFor = (sectionId: number) => requests.find((r) => r.addSectionId === sectionId)!;

        if (decision === "deny") {
            await resolve(tx, requestIds, "denied", adminId, note);
            return;
        }

        // Lock sections to update
        await tx
            .select({ sectionId: section.sectionId })
            .from(section)
            .where(inArray(section.sectionId, sectionIds))
            .orderBy(asc(section.sectionId))
            .for("update");

        const targets = (await loadEnrollmentTargetsByIds(tx, sectionIds)).map((t) => ({
            ...t,
            course: { ...t.course, requiresDeptConsent: false },
        }));

        const ctx = await loadContext(tx, studentId, targets);
        ctx.pendingSectionIds = new Set(); // these are the requests being decided

        const evaluations = evaluateCourses(targets, ctx);

        const problems = evaluations.flatMap((d) => (d.status === "blocked" ? d.messages : []));
        if (problems.length > 0) {
            throw new RegistrationError(`Cannot approve: ${[...new Set(problems)].join(" ")}`);
        }

        for (const [i, { section: s }] of targets.entries()) {
            const e = evaluations[i];
            const requestId = requestFor(s.sectionId).requestId;

            if (e.status === "enrolled") {
                await writeEnrolled(tx, studentId, s.sectionId);
                await updateSectionStatus(tx, s.sectionId);
                await resolve(tx, [requestId], "approved", adminId, note);
            } else if (e.status === "waitlisted") {
                await writeWaitlisted(tx, studentId, s.sectionId);
                await updateSectionStatus(tx, s.sectionId);
                await resolve(tx, [requestId], "waitlisted", adminId, note);
            } else {
                throw new RegistrationError("Cannot approve this request.");
            }
        }
    });
}

async function resolve(
    tx: Tx,
    requestIds: number[],
    status: "approved" | "denied" | "waitlisted",
    adminId: string,
    note: string,
) {
    await tx
        .update(registrationRequest)
        .set({ status, reviewedAt: sql`now()`, reviewedBy: adminId, adminNote: note || null })
        .where(inArray(registrationRequest.requestId, requestIds));
}