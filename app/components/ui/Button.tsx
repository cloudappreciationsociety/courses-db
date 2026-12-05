import type { ComponentProps } from "react";
import { cx } from "@/utils";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "onAccent" | "neutral" | "text" | "danger";
export type ButtonSize = "default" | "small" | "round" | "roundLarge";

// The class names, for elements that must look like a button but are not one (a <Link>)
export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "default", className?: string) {
    return cx(styles.button, styles[variant], size !== "default" && styles[size], className);
}

type Props = ComponentProps<"button"> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
};

export default function Button({ variant, size, className, type = "button", ...props }: Props) {
    return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}
