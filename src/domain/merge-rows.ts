import type { SyncedRow } from './types';

/**
 * Last write wins per row id. Returns the same `local` array when no remote row wins, so a pull
 * that brings nothing new does not look like a local edit to the store subscription and start
 * another sync (it used to loop about once a second while the app was open).
 */
export function mergeRows<T extends SyncedRow>(local: readonly T[], remote: readonly T[]): T[] {
  const byId = new Map(local.map((row) => [row.id, row]));
  let changed = false;
  for (const row of remote) {
    const mine = byId.get(row.id);
    if (!mine || row.updatedAt > mine.updatedAt) {
      byId.set(row.id, row);
      changed = true;
    }
  }
  return changed ? [...byId.values()] : (local as T[]);
}
