import Link from "next/link";
import type { Session } from "@/lib/queries";
import Badge from "@/components/ui/Badge";
import { fmt } from "@/utils";
import styles from "./SessionTabs.module.css";

// One tab per session; the first is the session being enrolled in
export default function SessionTabs({ sessions, selectedId }: { sessions: Session[]; selectedId: string }) {
    return (
        <nav aria-label="Sessions">
            <ul className={styles.tabs}>
                {sessions.map((s, i) => (
                    <li key={s.sessionId}>
                        <Link
                            href={`/schedule?session=${encodeURIComponent(s.sessionId)}`}
                            className={styles.tab}
                            aria-current={s.sessionId === selectedId ? "page" : undefined}
                        >
                            {fmt.sessionLabel(s)}
                            {i === 0 && <Badge>Enrolling</Badge>}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
