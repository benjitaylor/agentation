import type { Annotation } from "../types";

/** Apply a server snapshot without overwriting work done while it was loading. */
export function mergeSessionFeedback(
  before: readonly Annotation[],
  current: readonly Annotation[],
  incoming: readonly Annotation[],
  serverIds: ReadonlyMap<string, string>,
): Annotation[] {
  const serverId = (annotation: Annotation) => serverIds.get(annotation.id) ?? annotation.id;
  const previous = new Map(before.map(annotation => [serverId(annotation), annotation]));
  const latest = new Map(current.map(annotation => [serverId(annotation), annotation]));
  const receivedIds = new Set(incoming.map(annotation => annotation.id));
  const merged: Annotation[] = [];

  for (const remote of incoming) {
    const original = previous.get(remote.id);
    const local = latest.get(remote.id);
    // Absence from current storage represents a local deletion, including an
    // exit still on screen. Terminal server statuses remain authoritative.
    if (original && !local) continue;
    const edited = local && original && (local.comment !== original.comment || JSON.stringify(local.attachments) !== JSON.stringify(original.attachments));
    if (edited) merged.push({ ...remote, comment: local.comment, attachments: local.attachments });
    else if (local?.attachments?.length && remote.attachments === undefined) {
      // Older servers omit attachment metadata when reading the note back.
      merged.push({ ...remote, attachments: local.attachments });
    } else merged.push(remote);
  }

  // Notes created after the request began are not part of its snapshot.
  for (const [id, local] of latest) {
    if (!previous.has(id) && !receivedIds.has(id)) merged.push(local);
  }
  return merged;
}
