import type { Prereq } from "./queries";

// Tree node
export type PrereqNode =
    | { type: "course"; courseId: string; minGrade: string | null }
    | { type: "and" | "or" | "not"; children: PrereqNode[] };

// One completed attempt at a course.
export type Attempt = { grade: string | null; points: number | null };

export type Attempts = Map<string, Attempt[]>; // courseId -> completed attempts

export type GradePoints = Map<string, number | null>; // grade -> points (null for P, W, ...)

export const FAILING_GRADES = new Set(["F", "W"]);

// Build tree from all rows of course. Returns root node and null if no prerequisites exist.
export function buildTree(rows: Prereq[]): PrereqNode | null {
    // Parent prereq ID -> children
    const prereqChildren = new Map<number | null, Prereq[]>();

    for (const row of [...rows].sort((a, b) => a.prereqId - b.prereqId)) {
        const siblings = prereqChildren.get(row.parentPrereqId) ?? [];
        siblings.push(row);
        prereqChildren.set(row.parentPrereqId, siblings);
    }

    const convertToNode = (row: Prereq): PrereqNode =>
        row.prereqType === "course"
            ? { type: "course", courseId: row.targetCourseId ?? "", minGrade: row.minGrade }
            : {
                type: row.prereqType as "and" | "or" | "not",
                children: (prereqChildren.get(row.prereqId) ?? []).map(convertToNode),
            };

    const root = prereqChildren.get(null)?.[0];
    return root ? convertToNode(root) : null;
}

function leafSatisfied(leaf: Extract<PrereqNode, { type: "course" }>, attempts: Attempts, points: GradePoints) {
    const tries = attempts.get(leaf.courseId) ?? [];
    const minPoints = leaf.minGrade ? (points.get(leaf.minGrade) ?? null) : null;

    return tries.some((a) =>
        minPoints !== null
            ? a.points !== null && a.points >= minPoints // needs "C or better"
            : !FAILING_GRADES.has(a.grade ?? ""), // any passing attempt
    );
}

function leafMessage(leaf: Extract<PrereqNode, { type: "course" }>, attempts: Attempts) {
    const tries = attempts.get(leaf.courseId) ?? [];
    const needed = leaf.minGrade ? ` with a grade of ${leaf.minGrade} or better` : "";

    if (tries.length === 0) {
        return `Complete ${leaf.courseId}${needed}.`;
    }

    const earned = tries.map((a) => a.grade ?? "no grade").join(", ");

    return `${leaf.courseId} needs${needed || " a passing grade"} (your grade: ${earned}).`;
}

// "CS-UY 2134 (C or better)", "(A and B)", "(A or B)"
export function toString(node: PrereqNode): string {
    switch (node.type) {
        case "course":
            return node.minGrade ? `${node.courseId} (${node.minGrade} or better)` : node.courseId;
        case "and":
            return `(${node.children.map(toString).join(" AND ")})`;
        case "or":
            return `(${node.children.map(toString).join(" OR ")})`;
        case "not":
            return `NOT ${node.children.map(toString).join(", ")}`;
    }
}

// ok: whether the rule is satisfied; unmet: plain-English reasons it's not
export function evaluate(
    node: PrereqNode,
    attempts: Attempts,
    points: GradePoints,
): { ok: boolean; unmet: string[] } {
    switch (node.type) {
        case "course":
            return leafSatisfied(node, attempts, points)
                ? { ok: true, unmet: [] }
                : { ok: false, unmet: [leafMessage(node, attempts)] };

        case "and": {
            const results = node.children.map((c) => evaluate(c, attempts, points));

            return {
                ok: results.every((r) => r.ok),
                unmet: results.flatMap((r) => r.unmet),
            };
        }

        case "or": {
            if (node.children.length === 0) {
                return { ok: true, unmet: [] };
            }

            const results = node.children.map((c) => evaluate(c, attempts, points));
            if (results.some((r) => r.ok)) {
                return { ok: true, unmet: [] };
            }

            return {
                ok: false,
                unmet:
                    node.children.length === 1
                        ? results[0].unmet
                        : [`Complete one of: ${node.children.map(toString).join(", ")}.`],
            };
        }

        case "not": {
            const held = node.children.filter((c) => evaluate(c, attempts, points).ok);

            return held.length === 0
                ? { ok: true, unmet: [] }
                : { ok: false, unmet: [`Cannot enroll if you have taken: ${held.map(toString).join(", ")}.`] };
        }
    }
}