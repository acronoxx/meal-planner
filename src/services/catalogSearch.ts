// Main-thread side of the catalog worker: starts the loading (results go to the
// store through dispatch, like catalogLoader) and runs the searches.

import type { CatalogAction } from "../stores/slices/catalog";
import type { Food } from "../types";
import type { WorkerIn, WorkerOut } from "./catalogWorker";

export type SearchResult = {
  indices: Int32Array | null; // null = every food, in `order`
  total: number;
  counts: Record<string, number>; // per PNNS group, for the filter chips
};

let worker: Worker | null = null;
let received: Food[] = []; // batches from the worker, dispatched all at once
let parsed = 0; // loading progress: transient, kept here (not in the store)
const progressListeners = new Set<() => void>();
let order: string[] = [];
let nextId = 0;
const pending = new Map<number, (r: SearchResult) => void>();

function send(m: WorkerIn) {
  worker!.postMessage(m);
}

export function startCatalog(
  url: string,
  dispatch: (a: CatalogAction) => void,
) {
  if (worker) return; // StrictMode runs effects twice in dev
  dispatch({ type: "catalog/loadStarted" });
  worker = new Worker(new URL("./catalogWorker.ts", import.meta.url), {
    type: "module",
  });
  worker.onmessage = (e: MessageEvent<WorkerOut>) => {
    const m = e.data;
    switch (m.type) {
      case "progress":
        parsed = m.parsed;
        progressListeners.forEach((l) => l());
        break;
      case "foods":
        for (const f of m.foods) received.push(f); // no concat: no copy per batch
        break;
      case "loaded": {
        order = m.order;
        const foods = received;
        received = [];
        // One single store update with all the foods (see catalogWorker).
        dispatch({
          type: "catalog/chunkLoaded",
          payload: { foods, rejected: m.rejected },
        });
        dispatch({
          type: "catalog/loaded",
          payload: { total: foods.length, rejected: m.rejected },
        });
        break;
      }
      case "result":
        pending.get(m.id)?.({
          indices: m.indices,
          total: m.total,
          counts: m.counts,
        });
        pending.delete(m.id);
        break;
      case "error":
        dispatch({
          type: "catalog/loadFailed",
          payload: { message: m.message },
        });
        break;
    }
  };
  send({ type: "load", url });
}

// Ids of the foods sorted by name (available once the catalog is "ready").
export function catalogOrder(): string[] {
  return order;
}

export function searchCatalog(
  query: string,
  group: string | null,
): Promise<SearchResult> {
  const id = nextId++;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    send({ type: "search", id, query, group });
  });
}

// Loading progress, for useSyncExternalStore.
export function subscribeProgress(listener: () => void) {
  progressListeners.add(listener);
  return () => progressListeners.delete(listener);
}
export function getProgress(): number {
  return parsed;
}
