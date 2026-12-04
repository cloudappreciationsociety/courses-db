"use server";

import { revalidatePath } from "next/cache";
import { requireAdminId } from "@/lib/dal";
import { RegistrationError, reviewRequests } from "@/lib/registration";

// Submit on a response panel. The hidden requestId fields name the requests being answered.
export async function respondToRequests(
    _prev: { error?: string } | null,
    formData: FormData,
): Promise<{ error?: string }> {
    const adminId = await requireAdminId();

    const requestIds = [
        ...new Set(
            formData
                .getAll("requestId")
                .map((value) => Number(value))
                .filter((id) => Number.isInteger(id) && id > 0),
        ),
    ];
    const decision = formData.get("decision");
    const note = String(formData.get("note") ?? "").trim().slice(0, 1000);

    if (requestIds.length === 0) {
        return { error: "Invalid request." };
    }
    if (decision !== "approve" && decision !== "deny") {
        return { error: "Choose approve or deny." };
    }

    try {
        await reviewRequests(adminId, requestIds, decision, note);
    } catch (err) {
        if (err instanceof RegistrationError) {
            return { error: err.message };
        }

        console.error("respondToRequests failed", err);
        return { error: "Something went wrong and nothing was changed. Please try again." };
    }

    revalidatePath("/requests");
    revalidatePath("/schedule");
    return {};
}