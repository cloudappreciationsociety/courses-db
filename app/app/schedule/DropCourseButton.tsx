"use client";

import { useState } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import { useResultAction } from "@/hooks/useResultAction";
import { drop } from "./actions";
import styles from "./DropCourseButton.module.css";

export default function DropCourseButton({ courseId }: { courseId: string }) {
    const [confirming, setConfirming] = useState(false);
    const { run, pending, error, clearError } = useResultAction(drop);

    function cancel() {
        setConfirming(false);
        clearError();
    }

    return (
        <div className={styles.root}>
            {confirming ? (
                <div className={styles.confirm}>
                    <span>Drop course?</span>
                    <Button variant="onAccent" size="small" disabled={pending} onClick={() => run(courseId)}>
                        {pending ? "Dropping..." : "Confirm"}
                    </Button>
                    <Button variant="onAccent" size="small" disabled={pending} onClick={cancel}>
                        Cancel
                    </Button>
                </div>
            ) : (
                <Button variant="onAccent" size="small" onClick={() => setConfirming(true)}>
                    Drop course
                </Button>
            )}

            {error && <Alert className={styles.error}>{error}</Alert>}
        </div>
    );
}
