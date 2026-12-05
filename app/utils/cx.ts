// Joins class names, skipping falsy ones: cx(styles.a, isOpen && styles.b)
export function cx(...classes: (string | false | null | undefined)[]) {
    return classes.filter(Boolean).join(" ");
}
