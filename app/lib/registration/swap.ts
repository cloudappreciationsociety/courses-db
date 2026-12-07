import { asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { section } from "@/db/schema";
import { overlaps } from "./evaluate";
import { loadTakenSections } from "./load";
import { RegistrationError } from "./types";
import { fmt } from "@/utils";
import {
    promoteWaitlist,
    updateSectionStatus,
    writeDroppedEnrolled,
    writeDroppedWaitlisted,
    writeSwapRequest,
    writeEnrolled
} from "./tx";


export async function swapSections(studentId: string, fromSectionId: number, toSectionId: number): Promise<void> {
    await db.transaction(async (tx) => {

        if (fromSectionId === toSectionId) {
            throw new RegistrationError("Your swap target must be a different section.");
        }

        // Lock two sections in question
        await tx
            .select({ sectionId: section.sectionId })
            .from(section)
            .where(inArray(section.sectionId, [fromSectionId, toSectionId]))
            .orderBy(asc(section.sectionId))
            .for("update");

        const history = await loadTakenSections(tx, studentId);
        const [fromSection] = history.filter((r) => r.section.sectionId === fromSectionId && ["enrolled", "waitlisted"].includes(r.status));

        if (!fromSection) {
            throw new RegistrationError("You are not enrolled / waitlisted in the section you are trying to swap from.");
        }

        const [target] = await tx
            .select()
            .from(section)
            .where(eq(section.sectionId, toSectionId));

        if (!target) {
            throw new RegistrationError("The swap target does not exist.");
        }

        if (target.courseId !== fromSection.section.courseId || target.component !== fromSection.section.component) {
            throw new RegistrationError("Your swap target must be of the same component and of the same course.");
        }
        if (target.status === "closed" || target.status === "canceled") {
            throw new RegistrationError(`Your swap target is ${target.status}.`);
        }
        if (target.enrolledCount >= target.capacity) {
            throw new RegistrationError("Your swap target is full.");
        }
        if (history.some((h) => h.section.sectionId === toSectionId && (h.status === "enrolled" || h.status === "waitlisted"))) {
            throw new RegistrationError(`You are already enrolled / waitlisted in your swap target.`);
        }

        const conflict = history.find(
            (h) => h.status === "enrolled" && h.section.sectionId !== fromSectionId && overlaps(h.section, target),
        );
        if (conflict) {
            throw new RegistrationError(`Time conflict with:\n${fmt.sectionLabel(conflict.section)} (${fmt.timeSlot(conflict.section)}).`);
        }

        if (fromSection.status === "enrolled") {
            await writeDroppedEnrolled(tx, studentId, fromSectionId);
            await promoteWaitlist(tx, fromSectionId);
        } else if (fromSection.status === "waitlisted") {
            await writeDroppedWaitlisted(tx, studentId, fromSectionId, fromSection.waitlistPosition ?? 0);
        }

        await updateSectionStatus(tx, fromSectionId);

        await writeEnrolled(tx, studentId, toSectionId);
        await updateSectionStatus(tx, toSectionId);

        await writeSwapRequest(tx, studentId, fromSectionId, toSectionId);

        return { ok: true };
    });
}