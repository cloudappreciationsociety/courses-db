import { Suspense } from "react";
import { requireAdminId } from "@/lib/dal";
import * as requests from "@/lib/requests";
import Page from "@/components/layout/Page";
import CourseTitle from "@/components/course/CourseTitle";
import SectionBrief from "@/components/section/SectionBrief";
import ui from "@/components/ui/ui.module.css";
import AdminRequestCard from "./AdminRequestCard";
import styles from "./page.module.css";

async function PendingRequests() {
    await requireAdminId(); // admins only
    const pending = await requests.pendingForAdmin();

    if (pending.length === 0) {
        return <p className={ui.muted}>No pending requests.</p>;
    }

    return pending.map((r) => (
        <AdminRequestCard key={r.key} requestIds={r.requestIds}>
            <p className={styles.student}>{r.studentName}</p>
            <CourseTitle course={r.course} as="h3" />
            <ul className={ui.plainList}>
                {r.sections.map((s) => (
                    <li key={s.sectionId} className={ui.muted}>
                        <SectionBrief section={s} />
                    </li>
                ))}
            </ul>
        </AdminRequestCard>
    ));
}

export default function RequestsPage() {
    return (
        <Page title="Pending Requests" description="Students asking for department consent to enroll." narrow>
            <div className={styles.list}>
                <Suspense fallback={<p className={ui.muted}>Loading requests...</p>}>
                    <PendingRequests />
                </Suspense>
            </div>
        </Page>
    );
}
