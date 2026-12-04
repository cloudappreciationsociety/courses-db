import { Suspense } from "react";
import { requireAdminId } from "@/lib/dal";
import * as requests from "@/lib/requests";
import { fmt } from "@/utils";
import Topbar from "@/components/topbar/Topbar";
import AdminRequestCard from "./AdminRequestCard";
import styles from "./page.module.css";

async function PendingRequests() {
    await requireAdminId(); // admins only; everyone else is sent back to the catalog
    const groups = await requests.pendingForAdmin();

    if (groups.length === 0) {
        return <p className={styles.empty}>No pending requests.</p>;
    }

    return groups.map((g) => (
        <AdminRequestCard
            key={g.key}
            requestIds={g.requestIds}
            studentName={g.studentName}
            courseId={g.courseId}
            courseTitle={g.courseTitle}
            sections={g.sections.map((s) => fmt.sectionBrief(s))}
        />
    ));
}

export default function AdminRequestsPage() {
    return (
        <main className={styles.page}>
            <Topbar />
            <h1 className={styles.title}>Pending Requests</h1>
            <p className={styles.note}>Students asking for department consent to enroll.</p>

            <div className={styles.content}>
                <Suspense fallback={<p className={styles.empty}>Loading requests...</p>}>
                    <PendingRequests />
                </Suspense>
            </div>
        </main>
    );
}