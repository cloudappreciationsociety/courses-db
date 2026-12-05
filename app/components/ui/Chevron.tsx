import { cx } from "@/utils";
import styles from "./Chevron.module.css";

// "down": collapses/expands a card. "right": a <details> row (open state comes from the details).
export default function Chevron({ direction = "down", open }: { direction?: "down" | "right"; open?: boolean }) {
    return <span aria-hidden="true" className={cx(styles.chevron, styles[direction])} data-open={open} />;
}
