"use client";

import Form from "next/form";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import Button from "@/components/ui/Button";
import ui from "@/components/ui/ui.module.css";
import { cx } from "@/utils";
import styles from "./CourseSearch.module.css";

function SearchButton() {
    const { pending } = useFormStatus();

    return (
        <Button type="submit" variant="primary" disabled={pending}>
            {pending ? "Searching..." : "Search"}
        </Button>
    );
}

export default function CourseSearch() {
    const params = useSearchParams();
    const [query, setQuery] = useState(() => params.get("keywordQuery") ?? "");

    return (
        <Form action="/courses" className={styles.search}>
            <input
                name="keywordQuery"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title or course code"
                aria-label="Search courses"
                className={cx(ui.input, styles.input)}
            />
            <SearchButton />
        </Form>
    );
}
