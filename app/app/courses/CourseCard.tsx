"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Icon } from "@iconify/react";
import type { CourseWithSections } from "@/lib/queries";
import type { PrereqNode } from "@/lib/prereqs";
import Prerequisites from "./Prerequisites";
import CourseTitle from "@/components/course/CourseTitle";
import Button from "@/components/ui/Button";
import Chevron from "@/components/ui/Chevron";
import Alert from "@/components/ui/Alert";
import ui from "@/components/ui/ui.module.css";
import { cmp, cx, selectionProblem } from "@/utils";
import { addToCart, type AddToCartState } from "./actions";
import SectionCard, { SectionTableHeader } from "./SectionCard";
import styles from "./CourseCard.module.css";

// Disabled until the checked sections are one of each component; the title says why.
function CartButton({ problem }: { problem: string | null }) {
    const { pending } = useFormStatus();
    const label = problem ?? "Add checked sections to cart";

    return (
        <Button
            type="submit"
            variant="onAccent"
            size="roundLarge"
            disabled={pending || problem !== null}
            title={label}
            aria-label={label}
        >
            <Icon icon="carbon:shopping-cart-arrow-down" />
        </Button>
    );
}

// A catalog course: collapsed to its title, expanded to its description and sections,
// whose checkboxes are added to the cart with the cart button.
export default function CourseCard({
    course: c,
    prerequisites,
}: {
    course: CourseWithSections;
    prerequisites: PrereqNode | null; // built on the server (see the catalog page)
}) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [selected, setSelected] = useState<Set<number>>(() => new Set());

    // Clears the checkboxes once the course is in the cart.
    const [state, action] = useActionState(async (prev: AddToCartState, formData: FormData) => {
        const result = await addToCart(prev, formData);
        if (!result?.error) {
            setSelected(new Set());
        }
        return result;
    }, null);

    const problem = selectionProblem(c.sections, selected);

    function toggle(sectionId: number, checked: boolean) {
        setSelected((current) => {
            const next = new Set(current);
            if (checked) {
                next.add(sectionId);
            } else {
                next.delete(sectionId);
            }
            return next;
        });
    }

    return (
        <article className={cx(ui.card, styles.card)}>
            <form action={action}>
                <header className={styles.header}>
                    <CourseTitle course={c} size="large" />

                    <div className={styles.actions}>
                        <Button
                            variant="onAccent"
                            size="roundLarge"
                            aria-expanded={isExpanded}
                            aria-label={isExpanded ? "Collapse course" : "Expand course"}
                            onClick={() => setIsExpanded((open) => !open)}
                        >
                            <Chevron direction="down" open={isExpanded} />
                        </Button>

                        {isExpanded && c.sections.length > 0 && <CartButton problem={problem} />}
                    </div>

                    {isExpanded && (
                        <div className={styles.details}>
                            {c.description && <p className={styles.description}>{c.description}</p>}
                            <Prerequisites rule={prerequisites} />
                        </div>
                    )}
                </header>

                {isExpanded &&
                    (c.sections.length === 0 ? (
                        <p className={cx(ui.muted, styles.empty)}>No sections this session.</p>
                    ) : (
                        <div className={styles.sections}>
                            <SectionTableHeader />
                            <div className={styles.sectionList}>
                                {c.sections.toSorted(cmp.section).map((s) => (
                                    <SectionCard
                                        key={s.sectionId}
                                        section={s}
                                        checked={selected.has(s.sectionId)}
                                        onCheckedChange={(checked) => toggle(s.sectionId, checked)}
                                    />
                                ))}
                            </div>

                            {/* Guidance until something is ticked; a warning once the ticks are wrong. */}
                            {problem && (
                                <p className={cx(styles.hint, selected.size > 0 && styles.hintWarning)}>{problem}</p>
                            )}
                            {state?.error && <Alert className={styles.hint}>{state.error}</Alert>}
                        </div>
                    ))}
            </form>
        </article>
    );
}