import Link from "next/link";
import type { CourseWithSections } from "@/lib/queries";
import CourseTitle from "@/components/course/CourseTitle";
import SectionBrief from "@/components/section/SectionBrief";
import Button, { buttonClass } from "@/components/ui/Button";
import ui from "@/components/ui/ui.module.css";
import { cmp, cx, fmt } from "@/utils";
import { clearCart, removeFromCart } from "./actions";
import styles from "./CartSidebar.module.css";

function CartCourse({ course: c }: { course: CourseWithSections }) {
    return (
        <li className={styles.course}>
            <CourseTitle course={c} as="h3" />

            <ul className={ui.plainList}>
                {c.sections.toSorted(cmp.section).map((s) => (
                    <li key={s.sectionId} className={cx(ui.row, styles.section)}>
                        <SectionBrief section={s} fields={["title", "time", "instructors"]} />

                        <form action={removeFromCart}>
                            <input type="hidden" name="sectionId" value={s.sectionId} />
                            <Button
                                type="submit"
                                variant="danger"
                                size="small"
                                aria-label={`Remove ${fmt.sectionLabel(s)} from cart`}
                            >
                                Remove
                            </Button>
                        </form>
                    </li>
                ))}
            </ul>
        </li>
    );
}

// The cart beside the catalog: what is in it, and a link to the schedule page to enroll.
export default function CartSidebar({ courses }: { courses: CourseWithSections[] }) {
    // Counted once per course, so a lecture plus its lab do not double the credits.
    const credits = courses.reduce((total, c) => total + Number(c.credits), 0);

    return (
        <section className={cx(ui.card, styles.cart)}>
            <header className={styles.header}>
                <h2 className={styles.title}>Shopping cart</h2>
            </header>

            {courses.length === 0 ? (
                <p className={cx(ui.muted, styles.empty)}>
                    Your cart is empty. Check the sections you want in the catalog, then press the cart button on the course.
                </p>
            ) : (
                <>
                    <ul className={styles.courses}>
                        {courses.map((c) => (
                            <CartCourse key={c.courseId} course={c} />
                        ))}
                    </ul>

                    <footer className={styles.footer}>
                        <p className={styles.total}>{credits} credits</p>
                        <Link href="/schedule" className={buttonClass("primary")}>
                            Review and enroll
                        </Link>
                        <form action={clearCart}>
                            <Button type="submit" variant="text" size="small">
                                Clear cart
                            </Button>
                        </form>
                    </footer>
                </>
            )}
        </section>
    );
}
