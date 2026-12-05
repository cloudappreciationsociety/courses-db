"use client";

import { useActionState, useState, type ReactNode } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import ui from "@/components/ui/ui.module.css";
import { cx } from "@/utils";
import { respondToRequests } from "./actions";
import styles from "./AdminRequestCard.module.css";

export default function AdminRequestCard({ requestIds, children }: { requestIds: number[]; children: ReactNode }) {
    const [open, setOpen] = useState(false);
    const [state, action, pending] = useActionState(respondToRequests, null);

    return (
        <article className={cx(ui.card, styles.card)}>
            <div className={styles.summary}>
                <div className={styles.info}>{children}</div>

                <Button variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
                    Respond
                </Button>
            </div>

            {open && (
                <form action={action} className={styles.panel}>
                    {requestIds.map((id) => (
                        <input key={id} type="hidden" name="requestId" value={id} />
                    ))}

                    <label className={ui.field}>
                        Note to the student (optional)
                        <textarea name="note" rows={3} maxLength={1000} className={cx(ui.input, styles.textarea)} />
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

                    {state?.error && <Alert>{state.error}</Alert>}

                    <Button type="submit" variant="primary" disabled={pending} className={styles.submit}>
                        {pending ? "Submitting..." : "Submit"}
                    </Button>
                </form>
            )}
        </article>
    );
}
