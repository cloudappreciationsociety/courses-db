"use client";

import { useActionState } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import ui from "@/components/ui/ui.module.css";
import { login } from "./actions";
import styles from "./page.module.css";

export default function Login() {
    const [state, formAction, pending] = useActionState(login, undefined);

    return (
        <main className={styles.page}>
            <h1 className={styles.title}>Sign in</h1>

            <form action={formAction} className={styles.form}>
                <label className={ui.field}>
                    Net ID
                    <input name="netId" required autoComplete="username" className={ui.input} />
                </label>
                <label className={ui.field}>
                    Password
                    <input name="password" type="password" required autoComplete="current-password" className={ui.input} />
                </label>

                {state?.error && <Alert>{state.error}</Alert>}

                <Button type="submit" variant="primary" disabled={pending}>
                    {pending ? "Signing in..." : "Sign in"}
                </Button>
            </form>
        </main>
    );
}
