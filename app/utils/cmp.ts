import type { section as sectionTable } from "@/db/schema";
import type { SectionComponent } from "@/types";

type Section = Pick<typeof sectionTable.$inferSelect, "component" | "sectionCode">;

const componentSortOrder: SectionComponent[] = ["lecture", "laboratory", "recitation"];

// Lecture first, then lab, then recitation, then section code
export function section(a: Section, b: Section) {
    const componentRankA = componentSortOrder.indexOf(a.component as SectionComponent);
    const componentRankB = componentSortOrder.indexOf(b.component as SectionComponent);

    return (componentRankA - componentRankB) || a.sectionCode.localeCompare(b.sectionCode);
}
