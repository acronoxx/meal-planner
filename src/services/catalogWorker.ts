// Web worker: loads the catalog and answers the searches, so that the main
// thread (React, gestures) never parses, normalises or scans 200k foods
// which in our first attempts was VERY long and laggy.
//
//   main -> worker  { type: "load", url }            once
//                   { type: "search", id, query, group }
//   worker -> main  { type: "progress", parsed }          while parsing (no store update)
//                   { type: "foods", foods }               batches, after parsing (no store update)
//                   { type: "loaded", rejected, order }    then: ids sorted by name
//                   { type: "result", id, indices, total, counts }  indices into `order`
//                   { type: "error", message }

import Papa from "papaparse";
import type { Food, Row } from "../types";
import { matches, normalize, tokens } from "../utils/search";
import { rowToFood } from "./catalogLoader";

export type WorkerIn =
  | { type: "load"; url: string }
  | { type: "search"; id: number; query: string; group: string | null };

export type WorkerOut =
  | { type: "progress"; parsed: number }
  | { type: "foods"; foods: Food[] }
  | { type: "loaded"; rejected: number; order: string[] }
  | {
      type: "result";
      id: number;
      indices: Int32Array | null;
      total: number;
      counts: Record<string, number>;
    }
  | { type: "error"; message: string };

// All the foods are sent in ONE message: the reducer copies the `foods` record
// at every chunkLoaded, so N chunks cost O(N x size) on the main thread
// (measured: 11 batches = 2.4 s of freezes, growing with each batch).
const PROGRESS_EVERY = 20_000;
const RANK_LIMIT = 50_000; // above, results stay in alphabetical order

const ctx = self as unknown as {
  postMessage: (m: WorkerOut, transfer?: Transferable[]) => void;
};
function post(m: WorkerOut, transfer: Transferable[] = []) {
  ctx.postMessage(m, transfer);
}

// Search index, aligned arrays sorted by name.
let order: string[] = []; // food ids
let keys: string[] = []; // normalised "name brand"
let sortKeys: string[] = []; // keys without leading punctuation ('"Aceto…"' -> 'aceto…')
let groups: (string | null)[] = [];
let allCounts: Record<string, number> = {};

async function load(url: string) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();

    const raw: {
      id: string;
      key: string;
      sortKey: string;
      group: string | null;
    }[] = [];
    const foods: Food[] = [];
    let rejected = 0;

    Papa.parse<Row>(text, {
      header: true,
      skipEmptyLines: true,
      step: (r) => {
        const food = rowToFood(r.data);
        if (!food) {
          rejected++;
          return;
        }
        const key = normalize(`${food.name} ${food.brand ?? ""}`);
        raw.push({
          id: food.id,
          key,
          sortKey: key.replace(/^[^\p{L}\p{N}]+/u, ""),
          group: food.group,
        });
        foods.push(food);
        if (foods.length % PROGRESS_EVERY === 0)
          post({ type: "progress", parsed: foods.length });
      },
    });

    raw.sort((a, b) =>
      a.sortKey < b.sortKey ? -1 : a.sortKey > b.sortKey ? 1 : 0,
    );
    order = raw.map((x) => x.id);
    keys = raw.map((x) => x.key);
    sortKeys = raw.map((x) => x.sortKey);
    groups = raw.map((x) => x.group);
    allCounts = {};
    for (const g of groups) if (g) allCounts[g] = (allCounts[g] ?? 0) + 1;

    // Batches: deserialising 200k objects in one message freezes the main
    // thread (~1 s); 20k at a time keeps each message short.
    for (let i = 0; i < foods.length; i += 20_000)
      post({ type: "foods", foods: foods.slice(i, i + 20_000) });
    post({ type: "loaded", rejected, order });
  } catch (err) {
    post({
      type: "error",
      message: err instanceof Error ? err.message : String(err),
    });
  }
}

function search(id: number, query: string, group: string | null) {
  const t = tokens(query);
  if (t.length === 0 && group === null) {
    post({
      type: "result",
      id,
      indices: null,
      total: order.length,
      counts: allCounts,
    });
    return;
  }
  const counts: Record<string, number> = {};
  const found: number[] = [];
  for (let i = 0; i < keys.length; i++) {
    if (t.length && !matches(keys[i], t)) continue;
    const g = groups[i];
    if (g) counts[g] = (counts[g] ?? 0) + 1;
    if (group !== null && g !== group) continue;
    found.push(i);
  }
  // Relevance: name starts with the first word, then contains it as a word, then shorter names.
  if (t.length && found.length <= RANK_LIMIT) {
    function score(i: number): number {
      return sortKeys[i].startsWith(t[0])
        ? 0
        : keys[i].includes(` ${t[0]}`)
          ? 1
          : 2;
    }
    const scores = new Map(found.map((i) => [i, score(i)]));
    found.sort(
      (a, b) =>
        scores.get(a)! - scores.get(b)! || keys[a].length - keys[b].length,
    );
  }
  const indices = Int32Array.from(found);
  post({ type: "result", id, indices, total: indices.length, counts }, [
    indices.buffer,
  ]);
}

self.onmessage = (e: MessageEvent<WorkerIn>) => {
  const m = e.data;
  if (m.type === "load") void load(m.url);
  else if (m.type === "search") search(m.id, m.query, m.group);
};
