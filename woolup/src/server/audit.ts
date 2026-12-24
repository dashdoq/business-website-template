import type { Prisma } from "@/generated/prisma/client";
import { db, type Tx } from "./db";

type Entry = {
  actorId?: string | null;
  action: string;
  target?: [type: string, id: string];
  details?: Prisma.InputJsonObject;
};

export async function audit(entry: Entry, tx: Tx = db): Promise<void> {
  await tx.auditLog.create({
    data: {
      actorId: entry.actorId ?? null,
      action: entry.action,
      targetType: entry.target?.[0],
      targetId: entry.target?.[1],
      details: entry.details,
    },
  });
}
