import { Fragment } from "react";
import type { PrereqNode } from "@/lib/prereqs";
import styles from "./Prerequisites.module.css";

// One node as inline text. Groups inside groups get parentheses; a group of one is just its child.
function Rule({ node, nested = false }: { node: PrereqNode; nested?: boolean }) {
    if (node.type === "course") {
        return (
            <>
                <strong>{node.courseId}</strong>
                {node.minGrade && ` (${node.minGrade} or better)`}
            </>
        );
    }

    if (node.type === "not") {
        return (
            <>
                not <Rule node={node.children.length === 1 ? node.children[0] : { type: "or", children: node.children }} nested />
            </>
        );
    }

    if (node.children.length === 1) {
        return <Rule node={node.children[0]} nested={nested} />;
    }

    const parts = node.children.map((child, i) => (
        <Fragment key={i}>
            {i > 0 && ` ${node.type} `}
            <Rule node={child} nested />
        </Fragment>
    ));

    return nested ? <>({parts})</> : <>{parts}</>;
}

// "Prerequisites: CS-UY 1134 (C- or better) and CS-UY 2124 (C- or better)"
export default function Prerequisites({ rule }: { rule: PrereqNode | null }) {
    return (
        <p className={styles.prerequisites}>
            <span className={styles.label}>Prerequisites:</span> {rule ? <Rule node={rule} /> : "None"}
        </p>
    );
}