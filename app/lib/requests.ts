import "server-only";

import { and, asc, eq, isNotNull, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { appUser, course, registrationRequest, section } from "@/db/schema";
import * as queries from "@/lib/queries";
import { cmp } from "@/utils";

type Section = Awaited<ReturnType<typeof queries.sectionsByIds>>[number];

// One submission for one course: the request rows created together for a student's sections of the coourse
export type CourseRequest = {
    key: string;
    requestIds: number[]; // Requests for each section
    studentName: string;
    course: { courseId: string; title: string; credits: string };
    status: "pending" | "approved" | "denied" | "waitlisted";
    adminNote: string | null;
    submittedAt: number | null;
    reviewedAt: number | null; // ms since the epoch
    sections: Section[]; // Sections being requested
};

async function loadCourseRequests(where: SQL | undefined): Promise<CourseRequest[]> {
    const rows = await db
        .select({
            requestId: registrationRequest.requestId,
            studentId: registrationRequest.studentId,
            firstName: appUser.firstName,
            lastName: appUser.lastName,
            courseId: course.courseId,
            courseTitle: course.title,
            courseCredits: course.credits,
            sectionId: section.sectionId,
            status: registrationRequest.status,
            adminNote: registrationRequest.adminNote,
            submittedAt: registrationRequest.submittedAt,
            reviewedAt: registrationRequest.reviewedAt,
        })
        .from(registrationRequest)
        .innerJoin(section, eq(section.sectionId, registrationRequest.addSectionId))
        .innerJoin(course, eq(course.courseId, section.courseId))
        .innerJoin(appUser, eq(appUser.universityId, registrationRequest.studentId))
        .where(and(eq(registrationRequest.requestType, "enroll"), where))
        .orderBy(asc(registrationRequest.submittedAt), asc(registrationRequest.requestId));

    const sectionDetails = new Map(
        (await queries.sectionsByIds(rows.map((r) => r.sectionId))).map((s) => [s.sectionId, s]),
    );

    const requests = new Map<string, CourseRequest>();
    for (const r of rows) {
        const key = `${r.studentId}|${r.courseId}|${new Date(r.submittedAt).getTime()}`;

        let request = requests.get(key);
        if (!request) {
            request = {
                key,
                requestIds: [],
                studentName: `${r.firstName} ${r.lastName}`,
                course: { courseId: r.courseId, title: r.courseTitle, credits: r.courseCredits },
                status: "approved",
                adminNote: r.adminNote,
                submittedAt: r.submittedAt ? new Date(r.submittedAt).getTime() : null,
                reviewedAt: r.reviewedAt ? new Date(r.reviewedAt).getTime() : null,
                sections: [],
            };
            requests.set(key, request);
        }

        request.requestIds.push(r.requestId);
        const detail = sectionDetails.get(r.sectionId);
        if (detail) {
            request.sections.push(detail);
        }

        // One status for the group: pending beats denied beats waitlisted beats approved
        const rank = ["approved", "waitlisted", "denied", "pending"] as const;
        if (rank.indexOf(r.status as typeof rank[number]) > rank.indexOf(request.status)) {
            request.status = r.status as typeof rank[number];
        }
    }

    for (const g of requests.values()) {
        g.sections.sort(cmp.section);
    }

    return [...requests.values()];
}

// Everything waiting for an admin, oldest first
export async function pendingForAdmin() {
    return await loadCourseRequests(eq(registrationRequest.status, "pending"));
}

// Pending first, then the most recently reviewed
export async function requestsOfStudent(studentId: string, sessionId: string) {
    const courseRequests = await loadCourseRequests(
        and(
            eq(registrationRequest.studentId, studentId),
            eq(section.sessionId, sessionId),
            or(eq(registrationRequest.status, "pending"), isNotNull(registrationRequest.reviewedBy)),
        ),
    );

    return courseRequests.toSorted((a, b) => {
        if ((a.status === "pending") !== (b.status === "pending")) {
            return a.status === "pending" ? -1 : 1;
        }

        return (b.reviewedAt ?? 0) - (a.reviewedAt ?? 0);
    });
}
