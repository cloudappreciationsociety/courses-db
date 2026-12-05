"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { CourseWithSections } from "@/lib/queries";
import type { CartResult } from "@/lib/registration/types";
import Alert from "@/components/ui/Alert";
import Button, { buttonClass } from "@/components/ui/Button";
import ui from "@/components/ui/ui.module.css";
import { submitCart } from "./actions";
import EnrollingCourseCard from "./EnrollingCourseCard";
import styles from "./CartPanel.module.css";

function summarize(result: CartResult) {
    if (result.error) {
        return result.error;
    }

    const count = (status: string) => result.checks.filter((c) => c.status === status).length;
    const ok = count("enrolled");
    const waitlisted = count("waitlisted");
    const pending = count("pending");
    const blocked = count("blocked");
    const enroll = result.mode === "enroll";

    const parts = [
        ok > 0 && `${ok} ${enroll ? "enrolled" : "can be enrolled"}`,
        waitlisted > 0 && `${waitlisted} ${enroll ? "waitlisted" : "would be waitlisted"}`,
        pending > 0 && `${pending} waiting for department approval`,
        blocked > 0 && `${blocked} cannot be enrolled`,
    ].filter(Boolean);

    return `${enroll ? "Enrollment" : "Verification"} finished: ${parts.join(", ") || "nothing to check"}.`;
}

// The schedule page's cart: Verify / Enroll, the result, and each carted course with its status icons.
export default function CartPanel({ cartCourses }: { cartCourses: CourseWithSections[] }) {
    const [result, action, pending] = useActionState(submitCart, null);

    if (cartCourses.length === 0) {
        return (
            <div className={ui.emptyBox}>
                <p className={ui.muted}>Your cart is empty.</p>
                <Link href="/courses" className={buttonClass("primary")}>
                    Browse courses
                </Link>
            </div>
        );
    }

    const checks = Object.fromEntries((result?.checks ?? []).map((c) => [c.sectionId, c]));
    const failed = result !== null && (result.error !== undefined || result.checks.some((c) => c.status === "blocked"));

    return (
        <>
            <form action={action} className={styles.toolbar}>
                <p className={ui.muted}>These sections are in your cart but you have not enrolled in them yet.</p>

                <div className={styles.buttons}>
                    <Button type="submit" name="intent" value="verify" variant="secondary" disabled={pending}>
                        Verify
                    </Button>
                    <Button type="submit" name="intent" value="enroll" variant="primary" disabled={pending}>
                        {pending ? "Working..." : "Enroll"}
                    </Button>
                </div>
            </form>

            {result && (
                <Alert tone={failed ? "error" : "success"} className={styles.result}>
                    {summarize(result)}
                </Alert>
            )}

            {cartCourses.map((c) => (
                <EnrollingCourseCard key={c.courseId} course={c} checks={checks} />
            ))}
        </>
    );
}
