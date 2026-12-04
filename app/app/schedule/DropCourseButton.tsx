"use client";

import { useState, useTransition } from "react";
import { drop } from "./actions";
import styles from "./DropCourseButton.module.css";

// Top right of an enrolled course card. Drops every section of the course.
export default function DropCourseButton({ courseId }: { courseId: string }) {
    const [confirming, setConfirming] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    function performDrop() {
        startTransition(async () => {
            const result = await drop(courseId);
            if (result.error) {
                setError(result.error)
            };
        });
    }

    function cancel() {
        setConfirming(false);
        setError(null);
    }

    return (
        <div className={styles.root}>
            {confirming ? (
                <div className={styles.confirm}>
                    <span>Drop course?</span>
                    <button type="button" className={styles.button} disabled={pending} onClick={performDrop}>
                        {pending ? "Dropping..." : "Confirm"}
                    </button>
                    <button type="button" className={styles.button} disabled={pending} onClick={cancel}>
                        Cancel
                    </button>
                </div>
            ) : (
                <button type="button" className={styles.button} onClick={() => setConfirming(true)}>
                    Drop course
                </button>
            )}

            {error && (
                <p role="alert" className={styles.error}>
                    {error}
                </p>
            )}
        </div>
    );
}