import prisma from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export const REVISION_ENTITIES = ["hire", "resume", "project"] as const;
export type RevisionEntity = (typeof REVISION_ENTITIES)[number];

/** Keeps a full copy of what was saved, so any earlier version can be viewed and restored. */
export async function saveRevision(entity: RevisionEntity, entityId: string, snapshot: unknown, note: string) {
  await prisma.contentRevision.create({
    data: { entity, entityId, snapshot: JSON.parse(JSON.stringify(snapshot)) as Prisma.InputJsonValue, note: note.slice(0, 200) },
  });
}

export async function listRevisions(entity: RevisionEntity, entityId: string) {
  return prisma.contentRevision.findMany({
    where: { entity, entityId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}
