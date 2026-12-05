import { Fragment, type ReactNode } from "react";
import type { SectionWithDetails } from "@/lib/queries";
import { cx, fmt } from "@/utils";
import SectionStatus from "./SectionStatus";
import styles from "./SectionBrief.module.css";

export type SectionField = "title" | "time" | "instructors" | "location" | "room" | "mode" | "status" | "seats";

const RENDER: Record<SectionField, (s: SectionWithDetails) => ReactNode> = {
    title: (s) => <span className={styles.title}>{fmt.sectionTitle(s)}</span>,
    time: (s) => fmt.timeSlot(s),
    instructors: (s) => fmt.instructors(s),
    location: (s) => fmt.location(s).replace("\n", " · "),
    room: (s) => fmt.room(s),
    mode: (s) => fmt.instructionMode(s.instructionMode),
    status: (s) => <SectionStatus section={s} />,
    seats: (s) => fmt.seatsLeft(s),
};

const DEFAULT_FIELDS: SectionField[] = ["title", "time", "instructors"];

// A section summarised in one line ("Lecture A · M,W 11:00 - 12:20 · Campbell, Sam") with specific fields and order
export default function SectionBrief({
    section: s,
    fields = DEFAULT_FIELDS,
    layout = "inline",
    separator = " | ",
    truncate = false,
}: {
    section: SectionWithDetails;
    fields?: SectionField[];
    layout?: "inline" | "stacked";
    separator?: string;
    truncate?: boolean;
}) {
    return (
        <span className={cx(styles.brief, styles[layout], truncate && styles.truncate)}>
            {fields.map((field, i) => (
                <Fragment key={field}>
                    {layout === "inline" && i > 0 && separator}
                    <span className={styles.field}>{RENDER[field](s)}</span>
                </Fragment>
            ))}
        </span>
    );
}
