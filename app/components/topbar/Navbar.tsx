"use client"

import styles from "./Navbar.module.css";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavLink = { href: string; label: string };

// The links come from RoleNavbar, which knows who is logged in.
export default function Navbar({ links }: { links: NavLink[] }) {
    const pathname = usePathname();

    const isActive = (href: string) => {
        if (href === "/") return pathname === "/";
        return pathname === href || pathname.startsWith(`${href}/`);
    };

    return (
        <nav className={styles.nav}>
            {links.map((link) => (
                <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isActive(link.href) ? "page" : undefined}
                    className={styles.navLink}
                >
                    {link.label}
                </Link>
            ))}
        </nav>
    );
}