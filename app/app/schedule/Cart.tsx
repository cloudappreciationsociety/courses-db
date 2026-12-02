"use client";

import { useActionState } from "react";
import Link from "next/link";
import type { CourseWithSections } from "@/lib/queries";
import type { CartResult } from "@/lib/registration/types";
import { submitCart } from "./actions";
import EnrollingCourseCard from "./EnrollingCourseCard";
import styles from "./Cart.module.css";

function summarize(result: CartResult) {
    if (result.error) return result.error;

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

export default function Cart({ cartCourses }: { cartCourses: CourseWithSections[] }) {
    const [result, action, pending] = useActionState(submitCart, null);

    if (cartCourses.length === 0) {
        return (
            <div className={styles.emptyCart}>
                <p>Your cart is empty.</p>
                <Link href="/courses" className={styles.button}>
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
                <p className={styles.note}>These sections are in your cart but you have not enrolled in them yet.</p>

                <div className={styles.buttons}>
                    <button type="submit" name="intent" value="verify" disabled={pending} className={styles.secondary}>
                        Verify
                    </button>
                    <button type="submit" name="intent" value="enroll" disabled={pending} className={styles.button}>
                        {pending ? "Working..." : "Enroll"}
                    </button>
                </div>
            </form>

            {result && (
                <p className={styles.result} data-failed={failed} role="status">
                    {summarize(result)}
                </p>
            )}

            {cartCourses.map((c) => (
                <EnrollingCourseCard key={c.courseId} course={c} checks={checks} />
            ))}
        </>
    );
}