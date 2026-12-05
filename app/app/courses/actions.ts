"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { inCart, section } from "@/db/schema";
import { requireStudentId } from "@/lib/dal";
import { selectionProblem } from "@/utils";

// Pulls every <input name="sectionId"> out of a submitted form.
function sectionIdsFrom(formData: FormData) {
    const ids = formData
        .getAll("sectionId")
        .map((value) => Number(value))
        .filter((id) => Number.isInteger(id) && id > 0);
    return [...new Set(ids)];
}

// The cart shows on the catalog and on the schedule page.
function refreshCartViews() {
    revalidatePath("/courses");
    revalidatePath("/schedule");
}

export type AddToCartState = { error?: string } | null;

export async function addToCart(_prev: AddToCartState, formData: FormData): Promise<AddToCartState> {
    const studentId = await requireStudentId();
    const requested = sectionIdsFrom(formData);
    if (requested.length === 0) {
        return { error: "Select the sections you want first." };
    }

    const chosen = await db
        .select({ courseId: section.courseId, sessionId: section.sessionId })
        .from(section)
        .where(inArray(section.sectionId, requested));

    const courseIds = new Set(chosen.map((s) => s.courseId));
    const sessionIds = new Set(chosen.map((s) => s.sessionId));
    if (chosen.length !== requested.length || courseIds.size !== 1 || sessionIds.size !== 1) {
        return { error: "Those sections cannot be added together." };
    }

    const [courseId] = courseIds;
    const [sessionId] = sessionIds;

    const courseSections = await db
        .select({ sectionId: section.sectionId, component: section.component })
        .from(section)
        .where(and(eq(section.courseId, courseId), eq(section.sessionId, sessionId)));

    const problem = selectionProblem(courseSections, requested);
    if (problem) {
        return { error: problem };
    }

    await db.transaction(async (tx) => {
        await tx.delete(inCart).where(
            and(
                eq(inCart.studentId, studentId),
                inArray(inCart.sectionId, courseSections.map((s) => s.sectionId)),
            ),
        );

        await tx.insert(inCart).values(requested.map((sectionId) => ({ studentId, sectionId })));
    });

    refreshCartViews();
    return {};
}

export async function removeFromCart(formData: FormData) {
    const studentId = await requireStudentId();
    const sectionIds = sectionIdsFrom(formData);
    if (sectionIds.length === 0) {
        return;
    }

    await db
        .delete(inCart)
        .where(and(eq(inCart.studentId, studentId), inArray(inCart.sectionId, sectionIds)));

    refreshCartViews();
}

export async function clearCart() {
    const studentId = await requireStudentId();

    await db.delete(inCart).where(eq(inCart.studentId, studentId));

    refreshCartViews();
}