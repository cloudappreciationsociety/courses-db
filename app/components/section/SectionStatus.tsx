import type { section } from "@/db/schema";
import { fmt } from "@/utils";
import styles from "./SectionStatus.module.css";

type Section = Pick<typeof section.$inferSelect, "status" | "waitlistCount">;

// "Open" / "Waitlist (3)" / "Closed" / "Canceled" colored by status.
export default function SectionStatus({ section: s }: { section: Section }) {
    return (
        <span className={styles.status} data-status={s.status}>
            {fmt.sectionStatusLabel(s)}
        </span>
    );
}
