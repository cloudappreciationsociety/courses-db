import type { SectionWithDetails } from "@/lib/queries";
import Chevron from "@/components/ui/Chevron";
import SectionStatus from "@/components/section/SectionStatus";
import ui from "@/components/ui/ui.module.css";
import { cx, fmt } from "@/utils";
import styles from "./SectionCard.module.css";

// Column labels for the rows below; shares the grid template with them.
export function SectionTableHeader() {
    return (
        <div className={cx(styles.grid, styles.tableHeader, ui.eyebrow)}>
            <span />
            <span className={styles.sectionColumn}>Section</span>
            <span>Instructor</span>
            <span>Status</span>
            <span>Time</span>
        </div>
    );
}

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
    return (
        <div className={cx(styles.field, wide && styles.wide)}>
            <dt className={ui.eyebrow}>{label}</dt>
            <dd className={styles.value}>{children}</dd>
        </div>
    );
}

// One section of a catalog course: a checkbox row that expands to the section's details.
export default function SectionCard({
    section: s,
    checked,
    onCheckedChange,
}: {
    section: SectionWithDetails;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
}) {
    return (
        <details className={styles.card}>
            <summary className={cx(styles.grid, styles.row)}>
                <input
                    type="checkbox"
                    name="sectionId"
                    value={s.sectionId}
                    checked={checked}
                    onChange={(e) => onCheckedChange(e.target.checked)}
                    className={styles.checkbox}
                    aria-label={`Select ${fmt.sectionTitle(s)}`}
                />
                <span className={styles.name}>
                    <Chevron direction="right" />
                    {fmt.sectionTitle(s)}
                </span>
                <span>{fmt.instructors(s)}</span>
                <SectionStatus section={s} />
                <span>{fmt.timeSlot(s)}</span>
            </summary>

            <dl className={styles.body}>
                <Field label="Instruction mode">{fmt.instructionMode(s.instructionMode)}</Field>
                <Field label="Component">{fmt.sectionComponent(s)}</Field>
                <Field label="Room">{fmt.room(s)}</Field>
                <Field label="Seats">{fmt.seatsLeft(s)}</Field>
                {s.notes && (
                    <Field label="Notes" wide>
                        {s.notes}
                    </Field>
                )}
            </dl>
        </details>
    );
}