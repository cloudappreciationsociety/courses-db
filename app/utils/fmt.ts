import type { Semester, SectionInstructionMode } from "@/types";
import { timeSlot as ts, session as s, section as sec } from "@/db/schema";
import type { SectionWithDetails } from "@/lib/queries";

type TimeSlot = typeof ts.$inferSelect;
type Session = typeof s.$inferSelect;
type Section = typeof sec.$inferSelect;

const hhmm = (t: string) => t.slice(0, 5);

function capitalizeFirstLetter(str: string) {
    return str.charAt(0).toUpperCase() + str.slice(1)
}

export function sectionComponent(s: Pick<Section, "component">) {
    return capitalizeFirstLetter(s.component);
}

export function sectionTitle(s: Pick<Section, "component" | "sectionCode">) {
    return `${sectionComponent(s)} ${s.sectionCode}`
}

export function sectionLabel(s: Pick<Section, "courseId" | "component" | "sectionCode">) {
    return `${s.courseId} ${sectionTitle(s)}`
}

export function sectionStatusLabel(s: Pick<Section, "status" | "waitlistCount">) {
    switch (s.status) {
        case "open":
            return "Open";
        case "waitlist":
            return (s.waitlistCount > 0) ? `Waitlist (${s.waitlistCount})` : "Full (waitlist active)";
        case "closed":
            return "Closed";
        case "canceled":
            return "Canceled";
        default:
            return capitalizeFirstLetter(s.status);
    }
}

export function sessionLabel(session: Session) {
    return `${capitalizeFirstLetter(session.semester)} ${session.year}`
}

// "2026-09-01" -> "9/1/2026" (no Date object, so no time-zone shifts)
function shortDate(isoDate: string) {
    const [year, month, day] = isoDate.split("-");
    return `${Number(month)}/${Number(day)}/${year}`;
}

export function sessionDays(session: Session) {
    return `${shortDate(session.startDate)}-${shortDate(session.endDate)}`
}

const MODE_LABELS: Record<SectionInstructionMode, string> = {
    in_person: "In-Person",
    online: "Online",
    hybrid: "Hybrid",
};

export function instructionMode(mode: string) {
    return MODE_LABELS[mode as SectionInstructionMode];
}

export function careerLevel(careerLevel: string) {
    return capitalizeFirstLetter(careerLevel);
}

export function semester(semester: Semester) {
    return capitalizeFirstLetter(semester);
}

// "M,W 10:00 - 11:15". A section row has the same three columns, so it can be passed directly.
export function timeSlot(timeSlot: TimeSlot) {
    return `${timeSlot.timeSlotId} ${hhmm(timeSlot.startTime)} - ${hhmm(timeSlot.endTime)}`
}

export function userRole(role: string) {
    return capitalizeFirstLetter(role);
}

export function instructors(s: SectionWithDetails) {
    return s.teaches
        .map(({ appUser: u }) => `${u.lastName}, ${u.firstName}`)
        .join("; ") || "TBA";
}

export function room(s: SectionWithDetails) {
    return s.classroom
        ? `${s.classroom.building.name} Room ${s.classroom.roomNumber}`
        : "Online";
}

// "Online", or "In-Person" followed by the room on a second line
export function location(s: SectionWithDetails) {
    if (s.instructionMode === "online") {
        return "Online";
    }

    const mode = instructionMode(s.instructionMode);
    return s.classroom ? `${mode}\n${room(s)}` : mode;
}

export function waitlistPosition(position: number) {
    return `Waitlist position ${position}.`;
}

// "12 of 40 seats left"
export function seatsLeft(s: Pick<Section, "capacity" | "enrolledCount">) {
    return `${Math.max(s.capacity - s.enrolledCount, 0)} of ${s.capacity} seats left`;
}