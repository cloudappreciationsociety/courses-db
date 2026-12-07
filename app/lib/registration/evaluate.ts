import { section } from "@/db/schema";
import { evaluate, FAILING_GRADES } from "@/lib/prereqs";
import { fmt } from "@/utils";
import type { CheckStatus } from "./types";
import type { Ctx, Target } from "./load";

/* =====================================================================
   A course is blocked unless it is complete: the student must end up with one section of
   every component the course offers this session (a lecture AND its lab), counting the
   carted sections plus any the student already has in that course.

   A section is blocked when:
     - it is not in the newest session, or is canceled / closed
     - the student is already in it, or in another section of the same course and
       component, or has already completed that course and component (F / W can be retaken)
     - prerequisites are not met
     - it overlaps in time with a section the student is enrolled in (including
       sections of other courses enrolled earlier in the same run)
   Otherwise:
     - the course requires department consent -> pending (a request for an admin)
     - a seat is free and nobody is waiting -> enrolled
     - otherwise -> waitlisted
   ===================================================================== */

type Section = typeof section.$inferSelect;

export type Evaluation = {
    status: CheckStatus;
    messages: string[];
    waitlistPosition?: number;
    existingRequest?: boolean;
};

// "M,W" -> ["M", "W"]
function parseDays(slotId: string) {
    return slotId
        .split(",")
        .map((d) => d.trim())
        .filter(Boolean);
}

// Do they share a day in common and do their start-to-end intervals overlap?
export function overlaps(a: Section, b: Section) {
    return (
        a.sessionId === b.sessionId &&
        parseDays(a.timeSlotId).some((d) => parseDays(b.timeSlotId).includes(d)) &&
        a.startTime < b.endTime &&
        b.startTime < a.endTime
    );
}

function evaluateSection({ section: s, course: c }: Target, ctx: Ctx): Evaluation {
    const problems: string[] = [];

    if (s.sessionId !== ctx.enrollingSessionId) {
        problems.push("Registration is only open for the current session.");
    }
    if (s.status === "canceled") {
        problems.push("This section is canceled.");
    }
    if (s.status === "closed") {
        problems.push("This section is closed.");
    }

    for (const h of ctx.history) {
        if (h.section.sectionId === s.sectionId) {
            if (h.status === "enrolled") {
                problems.push("You are already enrolled in this section.");
            }
            if (h.status === "waitlisted") {
                problems.push("You are already on this section's waitlist.");
            }
            continue;
        }

        if (h.section.courseId !== s.courseId || h.section.component !== s.component) {
            continue;
        }

        if ((h.status === "enrolled" || h.status === "waitlisted") && h.section.sessionId === s.sessionId) {
            problems.push(
                `You are already ${h.status === "enrolled" ? "enrolled in" : "on the waitlist for"} ` +
                `another ${s.component} of ${s.courseId} (${h.section.sectionCode}).`,
            );
        } else if (h.status === "completed" && !FAILING_GRADES.has(h.grade ?? "")) {
            problems.push(`You already completed ${s.courseId} with a grade of: ${h.grade ?? "no grade"}.`);
        }
    }

    const prereqTree = ctx.prereqTrees.get(s.courseId);
    if (prereqTree) {
        const result = evaluate(prereqTree, ctx.attempts, ctx.points);
        if (!result.ok) {
            problems.push(...result.unmet.map((m) => `Unmet prerequisite:\n${m}`));
        }
    }

    for (const h of ctx.history) {
        if (h.status === "enrolled" && h.section.sectionId !== s.sectionId && overlaps(h.section, s)) {
            problems.push(`Time conflict with\n${fmt.sectionLabel(h.section)} (${fmt.timeSlot(h.section)})`);
        }
    }

    if (problems.length > 0) {
        return { status: "blocked", messages: [...new Set(problems)] };
    }

    if (ctx.pendingSectionIds.has(s.sectionId)) {
        return { status: "pending", messages: ["Already waiting for department approval."], existingRequest: true };
    }

    if (c.requiresDeptConsent) {
        return {
            status: "pending",
            messages: ["This course requires department consent.\nAn administrator will review your request."],
        };
    }

    const hasSeat = s.enrolledCount < s.capacity && s.waitlistCount === 0;
    if (hasSeat) {
        return { status: "enrolled", messages: [] };
    }

    return { status: "waitlisted", waitlistPosition: s.waitlistCount + 1, messages: ["This section is full."] };
}

// The components of a course the student would still be missing after this run, e.g. ["laboratory"].
function missingComponents(targets: Target[], ctx: Ctx): string[] {
    const { courseId } = targets[0].course;
    const sessionId = ctx.enrollingSessionId;

    const covered = new Set([
        ...targets.map((t) => t.section.component),
        ...ctx.history
            .filter((h) =>
                h.section.courseId === courseId &&
                h.section.sessionId === sessionId &&
                (h.status === "enrolled" || h.status === "waitlisted"))
            .map((h) => h.section.component),
    ]);

    return [...(ctx.componentsOffered.get(courseId) ?? [])].filter((c) => !covered.has(c));
}

// All sections of one course; if any fails, the whole course fails
function evaluateCourse(targets: Target[], ctx: Ctx): Evaluation[] {
    const missing = missingComponents(targets, ctx);
    if (missing.length > 0) {
        // Nothing is simulated, so this course cannot affect the ones after it.
        const message = `Add a ${missing.join(" and a ")} section of ${targets[0].course.courseId} to your cart: ` +
            "you need one section of each component.";
        return targets.map((t) => {
            const own = evaluateSection(t, ctx);
            return { status: "blocked", messages: [message, ...(own.status === "blocked" ? own.messages : [])] };
        });
    }

    const oldLength = ctx.history.length;

    const evaluations = targets.map((t) => {
        const e = evaluateSection(t, ctx);
        if (e.status === "enrolled" || e.status === "waitlisted") {
            // Simulate enrollment in this section
            ctx.history.push({
                status: e.status,
                grade: null,
                section: t.section,
                course: t.course,
                waitlistPosition: e.waitlistPosition ?? null
            });
        }
        return e;
    });

    const failed = targets.filter((_, i) => evaluations[i].status === "blocked");
    if (failed.length === 0) {
        return evaluations;
    }

    // Undo simulated enrollments so they cannot block later courses
    ctx.history.length = oldLength;

    const names = failed.map((t) => fmt.sectionLabel(t.section)).join(", ");
    return evaluations.map((d) =>
        d.status === "blocked"
            ? d
            : { status: "blocked", messages: [`Not enrolled because ${names} cannot be enrolled.`] },
    );
}

export function evaluateCourses(targets: Target[], ctx: Ctx): Evaluation[] {
    const evaluations: Evaluation[] = [];

    let start = 0;
    while (start < targets.length) {
        let end = start;

        // targets are sorted by course, so each course's sections are adjacent in the array
        while (end < targets.length && targets[end].course.courseId === targets[start].course.courseId) {
            end++;
        }

        evaluations.push(...evaluateCourse(targets.slice(start, end), ctx));
        start = end;
    }

    return evaluations;
}

export function toCheck(t: Target, e: Evaluation) {
    return {
        sectionId: t.section.sectionId,
        label: fmt.sectionLabel(t.section),
        status: e.status,
        waitlistPosition: e.waitlistPosition,
        messages: e.messages
    }
};