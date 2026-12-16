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
const pending = new Map<number, (r: SearchResult | null) => void>();
let failSearch: ((message: string) => void) | null = null;

function send(m: WorkerIn) {
  try {
    worker!.postMessage(m);
  } catch (error) {
    failSearch?.(String(error));
  }
}

export function startCatalog(
  url: string,
  dispatch: (a: CatalogAction) => void,
) {
  if (worker) return; // StrictMode runs effects twice in dev
  dispatch({ type: "catalog/loadStarted" });
  parsed = 0;
  progressListeners.forEach((l) => l());
  let active: Worker;
  try {
    active = new Worker(new URL("./catalogWorker.ts", import.meta.url), {
      type: "module",
    });
  } catch (error) {
    dispatch({
      type: "catalog/loadFailed",
      payload: { message: String(error) },
    });
    return;
  }
  worker = active;
  const timeout = window.setTimeout(
    () => fail("Délai de chargement dépassé"),
    120_000,
  );
  function fail(message: string) {
    if (worker !== active) return;
    window.clearTimeout(timeout);
    active.terminate();
    worker = null;
    failSearch = null;
    received = [];
    order = [];
    for (const finish of pending.values()) finish(null);
    pending.clear();
    dispatch({ type: "catalog/loadFailed", payload: { message } });
  }
  failSearch = fail;
  active.onerror = (e) => {
    e.preventDefault();
    fail(e.message || "Erreur du Worker");
  };
  active.onmessageerror = () => fail("Réponse du catalogue illisible");
  active.onmessage = (e: MessageEvent<WorkerOut>) => {
    if (worker !== active) return;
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
        window.clearTimeout(timeout);
        order = m.order;
        const foods = received;
        received = [];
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
        fail(m.message);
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
): Promise<SearchResult | null> {
  const fail = failSearch;
  if (!fail || !order.length) return Promise.resolve(null);
  const id = nextId++;
  return new Promise((resolve) => {
    const timeout = window.setTimeout(
      () => fail("Délai de recherche dépassé"),
      30_000,
    );
    pending.set(id, (result) => {
      window.clearTimeout(timeout);
      resolve(result);
    });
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
