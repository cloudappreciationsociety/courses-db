"use server";

import { revalidatePath } from "next/cache";
import { requireStudentId } from "@/lib/dal";
import { enrollCart, verifyCart, dropCourse, swapSections, RegistrationError, type CartResult } from "@/lib/registration";

export async function submitCart(_prev: CartResult | null, formData: FormData): Promise<CartResult> {
    const studentId = await requireStudentId();
    const mode = formData.get("intent") === "enroll" ? "enroll" : "verify";

    try {
        if (mode === "verify") {
            return { mode, checks: await verifyCart(studentId) };
        }

        const checks = await enrollCart(studentId);

        revalidatePath("/schedule");
        revalidatePath("/courses");
        return { mode, checks };
    } catch (err) {
        console.error("submitCart failed", err);

        return { mode, checks: [], error: "Something went wrong and nothing was changed. Please try again." };
    }
}

function fmtException(err: unknown): { error: string } {
    if (err instanceof RegistrationError) {
        return { error: err.message };
    }

    console.error("registration action failed", err);
    return { error: "Something went wrong and nothing was changed. Please try again." };
}

export async function drop(courseId: string): Promise<{ error?: string }> {
    const studentId = await requireStudentId();

    try {
        await dropCourse(studentId, courseId);

        revalidatePath("/schedule");
        revalidatePath("/courses");
        return {};
    } catch (err) {
        return fmtException(err);
    }
}

export async function swap(fromSectionId: number, toSectionId: number): Promise<{ error?: string }> {
    const studentId = await requireStudentId();

    try {
        await swapSections(studentId, fromSectionId, toSectionId);

        revalidatePath("/schedule");
        revalidatePath("/courses");
        return {};
    } catch (err) {
        return fmtException(err);
    }
}