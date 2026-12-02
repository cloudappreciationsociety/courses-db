"use server";

import { revalidatePath } from "next/cache";
import { requireStudentId } from "@/lib/dal";
import { enrollCart, verifyCart, type CartResult } from "@/lib/registration";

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