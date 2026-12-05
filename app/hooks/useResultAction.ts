"use client";

import { useState, useTransition } from "react";

type Result = { error?: string };

// Runs a server action that returns { error? } and keeps its error message
export function useResultAction<Args extends unknown[]>(action: (...args: Args) => Promise<Result>) {
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();

    function run(...args: Args) {
        setError(null);
        startTransition(async () => {
            const result = await action(...args);
            if (result.error) {
                setError(result.error);
            }
        });
    }

    return { run, pending, error, clearError: () => setError(null) };
}
