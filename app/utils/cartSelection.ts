import type { section } from "@/db/schema";

type Section = Pick<typeof section.$inferSelect, "sectionId" | "component">;

const NAMES: Record<string, string> = {
    lecture: "lecture",
    laboratory: "lab",
    recitation: "recitation",
};

// "lecture", "lecture and lab", "lecture, lab and recitation"
function list(components: string[]) {
    const names = components.map((c) => NAMES[c] ?? c);
    return names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export function selectionProblem(courseSections: Section[], selectedIds: Iterable<number>): string | null {
    const selected = new Set(selectedIds);
    const components = [...new Set(courseSections.map((s) => s.component))];

    const count = new Map(components.map((c) => [c, 0]));
    for (const s of courseSections) {
        if (selected.has(s.sectionId)) {
            count.set(s.component, (count.get(s.component) ?? 0) + 1);
        }
    }

    const missing = components.filter((c) => count.get(c) === 0);
    const extra = components.filter((c) => (count.get(c) ?? 0) > 1);

    if (extra.length > 0) {
        return `Select only one ${list(extra)}.`;
    }

    if (missing.length > 0) {
        return `Select one ${list(components)}.`;
    }

    return null;
}