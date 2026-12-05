import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { registrationRequest, section } from "@/db/schema";
import { fmt } from "@/utils";
import { enrollingSession } from "./enrollingSession";
import { overlaps } from "./evaluate";
import { loadEnrollmentTargetsByIds, loadTakenSections, type HistoryRow, type Target } from "./load";
import { updateSectionStatus, writeEnrolled, writeWaitlisted } from "./tx";
import { RegistrationError, type Tx } from "./types";

type Decision = "approve" | "deny";

function checkApproval(targets: Target[], taken: HistoryRow[], enrollingSessionId: string | undefined) {
    const problems: string[] = [];
    const active = taken.filter((h) => h.status === "enrolled" || h.status === "waitlisted");

    for (const [i, { section: s }] of targets.entries()) {
        const label = fmt.sectionLabel(s);

        if (s.sessionId !== enrollingSessionId) {
            problems.push(`${label} is not in the current session.`);
        }
        if (s.status === "closed" || s.status === "canceled") {
            problems.push(`${label} is ${s.status}.`);
        }

        for (const h of active) {
            if (h.section.sectionId === s.sectionId) {
                problems.push(`The student is already ${h.status} in ${label}.`);
            } else if (
                h.section.courseId === s.courseId &&
                h.section.component === s.component &&
                h.section.sessionId === s.sessionId
            ) {
                problems.push(`The student is already ${h.status} in ${fmt.sectionLabel(h.section)}.`);
            }
        }

        // Time conflicts: the student's enrolled sections, and the requested sections before this one
        const others = [
            ...taken.filter((h) => h.status === "enrolled").map((h) => h.section),
            ...targets.slice(0, i).map((t) => t.section),
        ];
        for (const o of others) {
            if (o.sectionId !== s.sectionId && overlaps(o, s)) {
                problems.push(`${label} has a time conflict with ${fmt.sectionLabel(o)} (${fmt.timeSlot(o)}).`);
            }
        }
    }

    return [...new Set(problems)];
}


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

        const targets = await loadEnrollmentTargetsByIds(tx, sectionIds);
        if (targets.length !== sectionIds.length) {
            throw new RegistrationError("Cannot approve: a requested section no longer exists.");
        }

        const [current] = await enrollingSession(tx);
        const taken = await loadTakenSections(tx, studentId);

        const problems = checkApproval(targets, taken, current?.sessionId);
        if (problems.length > 0) {
            throw new RegistrationError(`Cannot approve: ${problems.join(" ")}`);
        }

        for (const { section: s } of targets) {
            const requestId = requestFor(s.sectionId).requestId;
            const hasSeat = s.enrolledCount < s.capacity && s.waitlistCount === 0;

            if (hasSeat) {
                await writeEnrolled(tx, studentId, s.sectionId);
                await updateSectionStatus(tx, s.sectionId);
                await resolve(tx, [requestId], "approved", adminId, note);
            } else {
                await writeWaitlisted(tx, studentId, s.sectionId);
                await updateSectionStatus(tx, s.sectionId);
                await resolve(tx, [requestId], "waitlisted", adminId, note);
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