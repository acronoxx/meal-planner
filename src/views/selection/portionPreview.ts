// Transient state of the portion drag in the selection panel: the quantity
// being dragged, NOT in the store (it would create one undo step per pixel).
// Shared by two sibling views: the panel (which writes it) and the calendar
// (which shows the entry with its new size and the projected totals).
// Read with useSyncExternalStore, like the loading progress of the catalog.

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

// The entry as it would be with the dragged quantity (same entry otherwise).
export function previewedEntry(entry: Entry, p: PortionPreview | null): Entry {
  if (!p || p.entryId !== entry.id) return entry;
  return {
    ...entry,
    items: entry.items.map((it) =>
      it.id === p.itemId ? { ...it, qty: p.qty } : it,
    ),
  };
}
