import { Suspense } from "react";
import styles from "./Topbar.module.css";
import Navbar, { type NavLink } from "./Navbar";
import UserStatus from "./UserStatus";
import { verifySession } from "@/lib/dal";

const LINKS: Record<string, NavLink[]> = {
    student: [
        { href: "/courses", label: "Courses" },
        { href: "/schedule", label: "Schedule" },
    ],
    admin: [{ href: "/requests", label: "Requests" }],
};

async function RoleNavbar() {
    const { role } = await verifySession();

    return <Navbar links={LINKS[role] ?? []} />;
}

export default function Topbar() {
    return (
        <header className={styles.topbar}>
            <Suspense fallback={<div />}>
                <RoleNavbar />
            </Suspense>
            <Suspense>
                <UserStatus />
            </Suspense>
        </header>
    )
}