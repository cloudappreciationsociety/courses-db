import { desc } from "drizzle-orm";
import { session } from "@/db/schema";
import type { Tx } from "./types";

export async function enrollingSession(tx: Tx) {
    return await tx
        .select()
        .from(session)
        .orderBy(desc(session.endDate))
        .limit(1)
}