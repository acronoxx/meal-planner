// Share the live portion with the calendar without creating an undo step per pointer movement.

import { useSyncExternalStore } from "react";
import type { Entry } from "../../types";

export type PortionPreview = { entryId: string; itemId: string; qty: number };

let current: PortionPreview | null = null;
const listeners = new Set<() => void>();

export function setPortionPreview(p: PortionPreview | null) {
  if (p === current) return;
  current = p;
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePortionPreview(): PortionPreview | null {
  return useSyncExternalStore(subscribe, () => current);
}

export function previewedEntry(entry: Entry, p: PortionPreview | null): Entry {
  if (!p || p.entryId !== entry.id) return entry;
  return {
    ...entry,
    items: entry.items.map((it) =>
      it.id === p.itemId ? { ...it, qty: p.qty } : it,
    ),
  };
}
