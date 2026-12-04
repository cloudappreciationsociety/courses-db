"use client";

import { useActionState, useState } from "react";
import { respondToRequests } from "./actions";
import styles from "./AdminRequestCard.module.css";

export default function AdminRequestCard({
    requestIds,
    studentName,
    courseId,
    courseTitle,
    sections,
}: {
    requestIds: number[];
    studentName: string;
    courseId: string;
    courseTitle: string;
    sections: string[]; // one-line briefs
}) {
    const [open, setOpen] = useState(false);
    const [state, action, pending] = useActionState(respondToRequests, null);

    return (
        <article className={styles.card}>
            <div className={styles.summary}>
                <div className={styles.info}>
                    <p className={styles.student}>{studentName}</p>
                    <p className={styles.course}>
                        <span className={styles.code}>{courseId}</span> {courseTitle}
                    </p>
                    <ul className={styles.sections}>
                        {sections.map((brief) => (
                            <li key={brief}>{brief}</li>
                        ))}
                    </ul>
                </div>

                <button
                    type="button"
                    className={styles.respond}
                    aria-expanded={open}
                    onClick={() => setOpen(!open)}
                >
                    Respond
                </button>
            </div>

            {open && (
                <form action={action} className={styles.panel}>
                    {requestIds.map((id) => (
                        <input key={id} type="hidden" name="requestId" value={id} />
                    ))}

                    <label className={styles.field}>
                        Note to the student (optional)
                        <textarea name="note" rows={3} maxLength={1000} className={styles.textarea} />
                    </label>

                    <fieldset className={styles.choices}>
                        <legend className={styles.legend}>Decision</legend>
                        <label className={styles.choice}>
                            <input type="radio" name="decision" value="approve" required /> Approve
                        </label>
                        <label className={styles.choice}>
                            <input type="radio" name="decision" value="deny" required /> Deny
                        </label>
                    </fieldset>

                    {state?.error && (
                        <p role="alert" className={styles.error}>
                            {state.error}
                        </p>
                    )}

                    <button type="submit" disabled={pending} className={styles.submit}>
                        {pending ? "Submitting..." : "Submit"}
                    </button>
                </form>
            )}
        </article>
    );
}