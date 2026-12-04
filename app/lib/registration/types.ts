import type { db } from "@/db";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type CheckStatus = "enrolled" | "waitlisted" | "pending" | "blocked";

export type SectionCheck = {
    sectionId: number;
    label: string; // "CS-UY 3083 Lecture A"
    // verify: what WOULD happen. enroll: what DID happen.
    status: CheckStatus;
    waitlistPosition?: number;
    // Why a section is blocked, or a note for waitlisted / pending sections.
    messages: string[];
};

export type CartResult = {
    mode: "verify" | "enroll";
    checks: SectionCheck[];
    error?: string;
};

export class RegistrationError extends Error { };