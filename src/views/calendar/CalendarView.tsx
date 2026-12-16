// Keep gestures local until release so Escape can cancel without adding an undo step.

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ContextMenu, type MenuItem } from "../../components/ContextMenu";
import { Icon } from "../../components/Icon";
import { isModalOpen } from "../../utils/dom";
import {
  archiveMeal,
  copyEntries,
  deleteEntries,
  duplicateEntries,
  moveEntries,
  openMealEditor,
  openNotes,
  pasteAt,
  scaleEntry,
  selectDay,
  selectWeek,
  showDetails,
} from "../../stores/actionCreators";
import {
  entriesByDay,
  entryHasFood,
  notesByDay,
  totalsByDay,
} from "../../stores/selectors";
import { useAppStore } from "../../stores/store";
import type { DayString, Nutrients, SummaryPeriod } from "../../types";
import {
  formatShort,
  formatTime,
  formatWeekday,
  snap,
  splitDate,
  today,
  weekDays,
} from "../../utils/dates";
import { entryLook } from "../../utils/entryLook";
import { add, EMPTY, entryNutrients, fmt } from "../../utils/nutrition";
import { normalize, tokens } from "../../utils/search";
import { usePaletteDrag } from "../dnd/paletteDragContext";
import { previewedEntry, usePortionPreview } from "../selection/portionPreview";
import { RepeatModal } from "./RepeatModal";
import { EntryBlock, type Detail } from "./EntryBlock";
import {
  chipSize,
  computeLayout,
  GUTTER,
  intersects,
  kcalFromSize,
  minutesAt,
  setMinutesAt,
  yOf,
  type Box,
} from "./geometry";

type BandMode = "replace" | "add" | "subtract" | "toggle";
type Gesture =
  | {
      kind: "band";
      x0: number;
      y0: number;
      x1: number;
      y1: number;
      mode: BandMode;
    }
  | {
      kind: "move";
      grabbed: string;
      ids: string[];
      dx: number; // pointer offset (px), for the ghosts
      dy: number;
      target: { day: DayString; minutes: number }; // new slot of the grabbed entry
      duplicate: boolean;
      overMeals: boolean;
    }
  | { kind: "resize"; id: string; factor: number };

type Menu = {
  x: number;
  y: number;
  kind: "entry" | "slot" | "day" | "week";
  entryId?: string;
  day: DayString;
  minutes: number;
};

const THRESHOLD = 4;
const DOUBLE_CLICK_MS = 400;
const HOURS = Array.from({ length: 24 }, (_, h) => h);

const bandModeOf = (e: {
  shiftKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}): BandMode =>
  e.altKey
    ? "subtract"
    : e.ctrlKey || e.metaKey
      ? "toggle"
      : e.shiftKey
        ? "add"
        : "replace";

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));

function track(
  onMove: (e: PointerEvent) => void,
  onUp: (e: PointerEvent) => void,
  onCancel: () => void,
) {
  const key = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      end();
      onCancel();
    }
  };
  const up = (e: PointerEvent) => {
    end();
    onUp(e);
  };
  const cancel = () => {
    end();
    onCancel();
  };
  const end = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("keydown", key, true);
    document.body.classList.remove("dragging");
  };
  document.body.classList.add("dragging");
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
  window.addEventListener("keydown", key, true);
}

export function CalendarView() {
  const dispatch = useAppStore((s) => s.dispatch);
  const calendar = useAppStore((s) => s.calendar);
  const foods = useAppStore((s) => s.catalog.foods);
  const meals = useAppStore((s) => s.meals);
  const goals = useAppStore((s) => s.goals);
  const notes = useAppStore((s) => s.notes);
  const zoom = useAppStore((s) => s.ui.zoomLevel);
  const weekStart = useAppStore((s) => s.ui.weekStart);
  const searchText = useAppStore((s) => s.ui.searchText);
  const clipboardSize = useAppStore((s) => s.ui.clipboard.length);
  const selectedIds = useAppStore((s) => s.selection.ids);
  const hovered = useAppStore((s) => s.selection.hoveredElement);
  const { drag: paletteDrag } = usePaletteDrag();
  const portion = usePortionPreview();

  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [colW, setColW] = useState(140);
  const [viewH, setViewH] = useState(0); // height available for the 24 hours
  const [gesture, setGesture] = useState<Gesture | null>(null);
  const [repeatDays, setRepeatDays] = useState<DayString[] | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);
  const lastSlot = useRef<{ day: DayString; minutes: number } | null>(null);
  const spaceDown = useRef(false);
  const zoomAnchor = useRef<{ minute: number; clientY: number } | null>(null);

  const detail: Detail =
    zoom < 0.8 ? "compact" : zoom >= 1.5 ? "full" : "normal";
  const days = useMemo(() => weekDays(weekStart), [weekStart]);
  const todayDay = today();

  // --- Derived data (memoised) ---------------------------------------------
  const byDay = useMemo(
    () => entriesByDay(calendar, weekStart),
    [calendar, weekStart],
  );
  const totals = useMemo(() => totalsByDay(calendar, foods), [calendar, foods]);
  const dayNotes = useMemo(() => notesByDay(notes), [notes]);
  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);
  const layout = useMemo(
    () =>
      computeLayout(
        days,
        byDay,
        foods,
        colW,
        zoom,
        detail === "compact",
        viewH,
      ),
    [days, byDay, foods, colW, zoom, detail, viewH],
  );

  const looks = useMemo(() => {
    const out = new Map<
      string,
      { look: ReturnType<typeof entryLook>; lines: string[]; text: string }
    >();
    for (const id of layout.boxes.keys()) {
      const entry = calendar[id];
      const lines = entry.items.map((it) => {
        const f = foods[it.foodId];
        return `${f?.name ?? "…"} · ${fmt(it.qty)} ${f?.unit ?? "g"}`;
      });
      const text = normalize(
        entry.items.map((it) => foods[it.foodId]?.name ?? "").join(" "),
      );
      out.set(id, { look: entryLook(entry, foods, meals), lines, text });
    }
    return out;
  }, [layout, calendar, foods, meals]);

  const searchTokens = useMemo(() => tokens(searchText), [searchText]);

  // The palette drag needs "y -> minutes" with the current scale.
  useEffect(() => {
    setMinutesAt((y) => minutesAt(layout, y));
    return () => setMinutesAt(null);
  }, [layout]);

  // --- Size of the columns -----------------------------------------------------
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    // Integer sizes only: fractional pixels make icons and text blurry.
    // Include borders to avoid toggling the scrollbar on every resize.
    const ro = new ResizeObserver(() => {
      setColW(Math.max(92, Math.floor((el.clientWidth - GUTTER) / 7)));
      const head =
        (el.querySelector(".cal-head") as HTMLElement | null)?.offsetHeight ??
        0;
      const foot =
        (el.querySelector(".cal-foot") as HTMLElement | null)?.offsetHeight ??
        0;
      setViewH(Math.floor(el.clientHeight - head - foot) - 2);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Scroll to 07:00 at start and when "recentrer" is asked.
  const layoutRef = useRef(layout);
  useLayoutEffect(() => {
    layoutRef.current = layout;
  }, [layout]);
  const recenter = useCallback(() => {
    scrollRef.current?.scrollTo({
      top: layoutRef.current.hourTop[7] - 8,
      behavior: "smooth",
    });
  }, []);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: layoutRef.current.hourTop[7] - 8 });
    window.addEventListener("calendar:recenter", recenter);
    return () => window.removeEventListener("calendar:recenter", recenter);
  }, [recenter]);

  // Ctrl + wheel: zoom keeping the time under the pointer in place (non-passive listener).
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const content = contentRef.current!.getBoundingClientRect();
      zoomAnchor.current = {
        minute: minutesAt(layoutRef.current, e.clientY - content.top),
        clientY: e.clientY,
      };
      const z = useAppStore.getState().ui.zoomLevel;
      const next = Math.round(z * (e.deltaY < 0 ? 1.1 : 1 / 1.1) * 100) / 100;
      dispatch({ type: "ui/zoomChanged", payload: { zoomLevel: next } });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [dispatch]);

  useLayoutEffect(() => {
    const a = zoomAnchor.current;
    const el = scrollRef.current;
    if (!a || !el || !contentRef.current) return;
    const content = contentRef.current.getBoundingClientRect();
    el.scrollTop += yOf(layout, a.minute) - (a.clientY - content.top);
    zoomAnchor.current = null;
  }, [layout]);

  // --- Pointer helpers -------------------------------------------------------------
  const toContent = (clientX: number, clientY: number) => {
    const r = contentRef.current!.getBoundingClientRect();
    return { x: clientX - r.left, y: clientY - r.top };
  };
  const slotAt = (clientX: number, clientY: number) => {
    const { x, y } = toContent(clientX, clientY);
    const i = Math.max(0, Math.min(6, Math.floor((x - GUTTER) / colW)));
    return { day: days[i], minutes: minutesAt(layoutRef.current, y) };
  };

  // --- Entry press: click (select), double click (details) or move ---------------
  const lastClick = useRef<{ id: string; time: number } | null>(null);
  const onEntryDown = (e: React.PointerEvent, id: string) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const x0 = e.clientX;
    const y0 = e.clientY;
    const mods = { shift: e.shiftKey, toggle: e.ctrlKey || e.metaKey };
    const sel = useAppStore.getState().selection.ids;
    const entry = useAppStore.getState().calendar[id];
    const origin = splitDate(entry.date);
    const grabOffset = (() => {
      // Where in the slot the entry was grabbed: the target slot is the one under the pointer.
      const p = slotAt(x0, y0);
      return {
        days: days.indexOf(p.day) - days.indexOf(origin.day),
        minutes: p.minutes - origin.minutes,
      };
    })();
    let ids: string[] | null = null;
    let last: Gesture | null = null;
    let mealsZone: HTMLElement | null = null;

    const setMealsZone = (el: HTMLElement | null) => {
      if (mealsZone === el) return;
      mealsZone?.removeAttribute("data-drop-active");
      el?.setAttribute("data-drop-active", "");
      mealsZone = el;
    };

    track(
      (ev) => {
        if (!ids && Math.hypot(ev.clientX - x0, ev.clientY - y0) < THRESHOLD)
          return;
        if (!ids) {
          // The drag starts: move the selection if the entry is part of it.
          if (sel.includes(id)) ids = sel;
          else if (mods.shift || mods.toggle) {
            ids = [...sel, id];
            dispatch({ type: "selection/extended", payload: { ids: [id] } });
          } else {
            ids = [id];
            dispatch({ type: "selection/replaced", payload: { ids: [id] } });
          }
        }
        const zone =
          document
            .elementFromPoint(ev.clientX, ev.clientY)
            ?.closest<HTMLElement>('[data-drop="meals"]') ?? null;
        setMealsZone(zone);
        const p = slotAt(ev.clientX, ev.clientY);
        const dayIndex = Math.max(
          0,
          Math.min(6, days.indexOf(p.day) - grabOffset.days),
        );
        last = {
          kind: "move",
          grabbed: id,
          ids,
          dx: ev.clientX - x0,
          dy: ev.clientY - y0,
          target: {
            day: days[dayIndex],
            minutes: Math.max(
              0,
              Math.min(1425, p.minutes - snap(grabOffset.minutes, 15)),
            ),
          },
          duplicate: ev.altKey,
          overMeals: zone !== null,
        };
        setGesture(last);
      },
      () => {
        setMealsZone(null);
        setGesture(null);
        if (!ids) {
          if (mods.toggle)
            dispatch({ type: "selection/toggled", payload: { id } });
          else if (mods.shift)
            dispatch({ type: "selection/extended", payload: { ids: [id] } });
          else {
            dispatch({ type: "selection/replaced", payload: { ids: [id] } });
            // Calling preventDefault on pointerdown and re-rendering can suppress the native dblclick.
            const now = performance.now();
            const prev = lastClick.current;
            if (prev && prev.id === id && now - prev.time < DOUBLE_CLICK_MS) {
              lastClick.current = null;
              showDetails(null);
            } else lastClick.current = { id, time: now };
          }
          return;
        }
        const g = last;
        if (!g || g.kind !== "move") return;
        if (g.overMeals) return openMealEditor(null, g.ids);
        const dDays = days.indexOf(g.target.day) - days.indexOf(origin.day);
        const dMin = g.target.minutes - origin.minutes;
        if (days.indexOf(origin.day) < 0) return;
        if (g.duplicate) duplicateEntries(g.ids, dDays, dMin);
        else moveEntries(g.ids, dDays, dMin);
      },
      () => {
        setMealsZone(null);
        setGesture(null);
      },
    );
  };

  // --- Resize handle: portion -------------------------------------------------------
  const onResizeDown = (e: React.PointerEvent, id: string) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const box = layout.boxes.get(id);
    const entry = calendar[id];
    if (!box || !entry) return;
    const x0 = e.clientX;
    const y0 = e.clientY;
    const kcal0 = box.kcal;
    const s0 = chipSize(kcal0, zoom);
    const single = entry.items.length === 1 ? entry.items[0].qty : null;
    let factor = 1;
    track(
      (ev) => {
        const d = Math.max(ev.clientX - x0, ev.clientY - y0); // drag down / right to grow
        const kcal = kcalFromSize(Math.max(18, s0 + d), zoom);
        let f = kcal0 > 0 ? kcal / kcal0 : 1;
        if (single !== null)
          f = Math.max(5, snap(single * f, 5)) / single;
        else f = Math.max(0.05, snap(f, 0.05));
        factor = f;
        setGesture({ kind: "resize", id, factor: f });
      },
      () => {
        setGesture(null);
        scaleEntry(id, factor);
      },
      () => setGesture(null),
    );
  };

  // --- Empty space: rubber band or pan ---------------------------------------------
  const onContentDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-entry-id]")) return;
    const el = scrollRef.current!;
    if (e.button === 1 || (e.button === 0 && spaceDown.current)) {
      e.preventDefault();
      const x0 = e.clientX,
        y0 = e.clientY,
        sx = el.scrollLeft,
        sy = el.scrollTop;
      el.classList.add("panning");
      track(
        (ev) => {
          el.scrollLeft = sx - (ev.clientX - x0);
          el.scrollTop = sy - (ev.clientY - y0);
        },
        () => el.classList.remove("panning"),
        () => el.classList.remove("panning"),
      );
      return;
    }
    if (e.button !== 0) return;
    e.preventDefault();
    const p0 = toContent(e.clientX, e.clientY);
    let band: Gesture | null = null;
    track(
      (ev) => {
        const p = toContent(ev.clientX, ev.clientY);
        if (!band && Math.hypot(p.x - p0.x, p.y - p0.y) < THRESHOLD) return;
        band = {
          kind: "band",
          x0: p0.x,
          y0: p0.y,
          x1: p.x,
          y1: p.y,
          mode: bandModeOf(ev),
        };
        setGesture(band);
      },
      (ev) => {
        setGesture(null);
        if (!band || band.kind !== "band") {
          lastSlot.current = slotAt(ev.clientX, ev.clientY);
          if (!ev.shiftKey && !ev.ctrlKey && !ev.metaKey)
            dispatch({ type: "selection/cleared" });
          return;
        }
        dispatch({
          type: "selection/replaced",
          payload: { ids: bandResult(band, bandModeOf(ev)) },
        });
      },
      () => setGesture(null),
    );
  };

  const bandResult = (
    g: Extract<Gesture, { kind: "band" }>,
    mode: BandMode,
  ) => {
    const r = {
      left: Math.min(g.x0, g.x1),
      top: Math.min(g.y0, g.y1),
      width: Math.abs(g.x1 - g.x0),
      height: Math.abs(g.y1 - g.y0),
    };
    const hits = [...layout.boxes.values()]
      .filter((b) => intersects(r, b))
      .map((b) => b.id);
    const cur = useAppStore.getState().selection.ids;
    if (mode === "replace") return hits;
    if (mode === "add") return [...new Set([...cur, ...hits])];
    if (mode === "subtract") return cur.filter((id) => !hits.includes(id));
    return [
      ...cur.filter((id) => !hits.includes(id)),
      ...hits.filter((id) => !cur.includes(id)),
    ];
  };
  const bandPreview = useMemo(() => {
    if (gesture?.kind !== "band") return null;
    return new Set(bandResult(gesture, gesture.mode));
  }, [gesture, layout]); // eslint-disable-line

  // --- Keyboard shortcuts of the main view ----------------------------------------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || isModalOpen()) return;
      if (e.key === " ") {
        spaceDown.current = e.type === "keydown";
        scrollRef.current?.classList.toggle("can-pan", spaceDown.current);
        e.preventDefault();
        return;
      }
      if (e.type !== "keydown") return;
      const s = useAppStore.getState();
      const ids = s.selection.ids;
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      const slot = lastSlot.current ?? {
        day: s.ui.weekStart,
        minutes: 12 * 60,
      };
      const run = (f: () => void) => {
        e.preventDefault();
        f();
      };
      if (k === "delete" || k === "backspace") run(() => deleteEntries(ids));
      else if (mod && k === "c") run(() => copyEntries(ids));
      else if (mod && k === "x")
        run(() => (copyEntries(ids), deleteEntries(ids)));
      else if (mod && k === "v") run(() => pasteAt(slot.day, slot.minutes));
      else if (mod && k === "d") run(() => duplicateEntries(ids, 1, 0));
      else if (mod && k === "a") run(() => selectWeek());
      else if (mod && k === "g") run(() => openMealEditor(null, ids));
      else if (k === "enter" && ids.length) run(() => showDetails(null));
      else if (!mod && k === "n") {
        // Note for the day of the selection, else the last pointed day.
        const first = ids.map((id) => s.calendar[id]).find(Boolean);
        run(() => openNotes(first ? splitDate(first.date).day : slot.day));
      } else if (k === "escape") dispatch({ type: "selection/cleared" });
      else if (!mod && k === "arrowup")
        run(() => moveEntries(ids, 0, e.shiftKey ? -60 : -15));
      else if (!mod && k === "arrowdown")
        run(() => moveEntries(ids, 0, e.shiftKey ? 60 : 15));
      else if (!mod && k === "arrowleft") run(() => moveEntries(ids, -1, 0));
      else if (!mod && k === "arrowright") run(() => moveEntries(ids, 1, 0));
      else if (!mod && (k === "+" || k === "="))
        run(() =>
          dispatch({
            type: "ui/zoomChanged",
            payload: { zoomLevel: s.ui.zoomLevel * 1.2 },
          }),
        );
      else if (!mod && (k === "-" || k === "_"))
        run(() =>
          dispatch({
            type: "ui/zoomChanged",
            payload: { zoomLevel: s.ui.zoomLevel / 1.2 },
          }),
        );
      else if (!mod && k === "0")
        run(() => (dispatch({ type: "ui/viewReset" }), recenter()));
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, [dispatch, recenter]);

  // --- Hover (linking) and bilan ---------------------------------------------------
  const onEnter = useCallback(
    (id: string) =>
      dispatch({
        type: "selection/hovered",
        payload: { hovered: { kind: "entry", id } },
      }),
    [dispatch],
  );
  const onLeave = useCallback(
    () => dispatch({ type: "selection/hovered", payload: { hovered: null } }),
    [dispatch],
  );
  const hoverDay = (day: DayString | null) =>
    dispatch({
      type: "selection/hovered",
      payload: { hovered: day ? { kind: "day", date: day } : null },
    });
  const openSummary = (period: SummaryPeriod, day: DayString) =>
    dispatch({ type: "ui/summaryOpened", payload: { period, day } });

  // --- Context menu ------------------------------------------------------------------
  const onEntryMenu = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    if (!useAppStore.getState().selection.ids.includes(id))
      dispatch({ type: "selection/replaced", payload: { ids: [id] } });
    setMenu({
      x: e.clientX,
      y: e.clientY,
      kind: "entry",
      entryId: id,
      ...slotAt(e.clientX, e.clientY),
    });
  };
  const onSlotMenu = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("[data-entry-id]")) return;
    e.preventDefault();
    const slot = slotAt(e.clientX, e.clientY);
    lastSlot.current = slot;
    setMenu({ x: e.clientX, y: e.clientY, kind: "slot", ...slot });
  };
  const onPeriodMenu = (e: React.MouseEvent, day?: DayString) => {
    e.preventDefault();
    setMenu({
      x: e.clientX,
      y: e.clientY,
      kind: day ? "day" : "week",
      day: day ?? weekStart,
      minutes: 0,
    });
  };
  const menuItems = (m: Menu): MenuItem[] => {
    const ids = useAppStore.getState().selection.ids;
    const n = ids.length;
    const repeatWeek = {
      label: "Répéter la semaine…",
      disabled: !days.some((day) => byDay[day]?.length),
      onSelect: () => setRepeatDays(days),
    };
    if (m.kind === "week")
      return [
        repeatWeek,
        {
          label: "Sélectionner la semaine",
          shortcut: "Ctrl A",
          onSelect: selectWeek,
        },
        {
          label: "Bilan de la semaine",
          onSelect: () => openSummary("week", weekStart),
        },
      ];
    if (m.kind === "entry") {
      const mealId = m.entryId && calendar[m.entryId]?.mealId;
      return [
        ...(mealId && meals[mealId]?.archived
          ? [
              {
                label: "Désarchiver le repas",
                onSelect: () => archiveMeal(mealId, false),
              },
            ]
          : []),
        {
          label: "Voir le détail",
          shortcut: "Entrée",
          onSelect: () => showDetails(null),
        },
        "separator",
        {
          label: n > 1 ? `Copier (${n})` : "Copier",
          shortcut: "Ctrl C",
          onSelect: () => copyEntries(ids),
        },
        {
          label: "Couper",
          shortcut: "Ctrl X",
          onSelect: () => (copyEntries(ids), deleteEntries(ids)),
        },
        {
          label: "Dupliquer au jour suivant",
          shortcut: "Ctrl D",
          onSelect: () => duplicateEntries(ids, 1, 0),
        },
        {
          label: "Créer un repas avec la sélection",
          shortcut: "Ctrl G",
          onSelect: () => openMealEditor(null, ids),
        },
        {
          label: "Ajouter une note pour ce jour",
          shortcut: "N",
          onSelect: () => openNotes(m.day),
        },
        "separator",
        {
          label: n > 1 ? `Supprimer (${n})` : "Supprimer",
          shortcut: "Suppr",
          danger: true,
          onSelect: () => deleteEntries(ids),
        },
      ];
    }
    const items: MenuItem[] = [
      {
        label: "Répéter la journée…",
        disabled: !byDay[m.day]?.length,
        onSelect: () => setRepeatDays([m.day]),
      },
      repeatWeek,
      "separator",
    ];
    if (m.kind === "slot")
      items.unshift({
        label: `Coller ici (${formatTime(m.minutes)})`,
        shortcut: "Ctrl V",
        disabled: clipboardSize === 0,
        onSelect: () => pasteAt(m.day, m.minutes),
      });
    return [
      ...items,
      {
        label: "Ajouter une note pour ce jour",
        shortcut: "N",
        onSelect: () => openNotes(m.day),
      },
      {
        label: "Sélectionner la journée",
        onSelect: () => selectDay(m.day, false),
      },
      { label: "Tout sélectionner", shortcut: "Ctrl A", onSelect: selectWeek },
      "separator",
      { label: "Bilan du jour", onSelect: () => openSummary("day", m.day) },
    ];
  };

  // --- Projected totals (live constraint feedback during a gesture) ----------------
  const projected = useMemo(() => {
    const out = new Map<DayString, Nutrients>(
      days.map((d) => [d, totals.get(d) ?? EMPTY]),
    );
    const shift = (d: DayString, n: Nutrients, sign: number) => {
      const cur = out.get(d);
      if (!cur) return;
      const next = { ...cur };
      for (const k of Object.keys(n) as (keyof Nutrients)[])
        next[k] = cur[k] + sign * n[k];
      out.set(d, next);
    };
    if (gesture?.kind === "move" && !gesture.overMeals) {
      const grabbedDay = splitDate(calendar[gesture.grabbed]?.date ?? "").day;
      const dDays = days.indexOf(gesture.target.day) - days.indexOf(grabbedDay);
      for (const id of gesture.ids) {
        const e = calendar[id];
        if (!e) continue;
        const n = entryNutrients(e, foods);
        const i = days.indexOf(splitDate(e.date).day);
        if (i < 0) continue;
        if (!gesture.duplicate) shift(days[i], n, -1);
        if (days[i + dDays]) shift(days[i + dDays], n, 1);
      }
    } else if (gesture?.kind === "resize") {
      const e = calendar[gesture.id];
      if (e)
        shift(
          splitDate(e.date).day,
          entryNutrients(e, foods),
          gesture.factor - 1,
        );
    } else if (
      paletteDrag?.target?.kind === "slot" &&
      paletteDrag.payload.kind === "food"
    ) {
      const f = foods[paletteDrag.payload.id];
      if (f)
        shift(
          paletteDrag.target.day,
          entryNutrients(
            {
              id: "",
              date: "",
              mealId: null,
              items: [{ id: "", foodId: f.id, qty: 100 }],
            },
            foods,
          ),
          1,
        );
    } else if (portion) {
      const e = calendar[portion.entryId];
      if (e) {
        const day = splitDate(e.date).day;
        shift(day, entryNutrients(e, foods), -1);
        shift(day, entryNutrients(previewedEntry(e, portion), foods), 1);
      }
    }
    return out;
  }, [days, totals, gesture, calendar, foods, paletteDrag, portion]);

  const weekTotal = useMemo(
    () => days.reduce((acc, d) => add(acc, projected.get(d)!), EMPTY),
    [days, projected],
  );

  // --- Rendering ------------------------------------------------------------------------
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
  const moving = gesture?.kind === "move" ? new Set(gesture.ids) : null;
  const hoveredDay = hovered?.kind === "day" ? hovered.date : null;
  const dropTarget =
    paletteDrag?.target?.kind === "slot"
      ? { ...paletteDrag.target, label: paletteDrag.look.label }
      : gesture?.kind === "move" && !gesture.overMeals
        ? {
            ...gesture.target,
            label: gesture.duplicate ? "Copie" : "Déplacer ici",
          }
        : null;

  const renderEntry = (b: Box, ghost = false) => {
    const entry = calendar[b.id];
    const info = looks.get(b.id)!;
    let { left, top, width, height } = b;
    let kcal = b.kcal;
    let lines = info.lines;
    if (ghost && gesture?.kind === "move") {
      left += gesture.dx;
      top += gesture.dy;
    }
    if (gesture?.kind === "resize" && gesture.id === b.id) {
      kcal = b.kcal * gesture.factor;
      const s = chipSize(kcal, zoom);
      if (b.kind === "chip") width = s;
      height = s;
      lines = entry.items.map((it) => {
        const f = foods[it.foodId];
        return `${f?.name ?? "…"} · ${fmt(Math.max(5, Math.round(it.qty * gesture.factor)))} ${f?.unit ?? "g"}`;
      });
    }
    if (portion?.entryId === b.id) {
      const shown = previewedEntry(entry, portion);
      kcal = entryNutrients(shown, foods).kcal;
      const s = chipSize(kcal, zoom);
      if (b.kind === "chip") width = s;
      height = s;
      lines = shown.items.map((it) => {
        const f = foods[it.foodId];
        return `${f?.name ?? "…"} · ${fmt(it.qty)} ${f?.unit ?? "g"}`;
      });
    }
    const hoveredEntry = hovered?.kind === "entry" && hovered.id === b.id;
    const linked =
      (hovered?.kind === "food" && entryHasFood(entry, hovered.id)) ||
      (hovered?.kind === "meal" && entry.mealId === hovered.id);
    const hit =
      searchTokens.length > 0 &&
      searchTokens.every((t) => info.text.includes(t));
    return (
      <EntryBlock
        key={ghost ? `ghost-${b.id}` : b.id}
        id={b.id}
        kind={b.kind}
        left={left}
        top={top}
        width={width}
        height={height}
        look={info.look}
        kcal={kcal}
        time={formatTime(splitDate(entry.date).minutes)}
        lines={lines}
        detail={detail}
        selected={selected.has(b.id) && !ghost}
        preview={bandPreview?.has(b.id) ?? false}
        hovered={hoveredEntry && !ghost}
        linked={linked && !ghost}
        searchHit={hit && !ghost}
        dimmed={
          !ghost &&
          ((moving?.has(b.id) &&
            !(gesture?.kind === "move" && gesture.duplicate)) ||
            (searchTokens.length > 0 && !hit))
        }
        dropTarget={
          paletteDrag?.target?.kind === "entry" &&
          paletteDrag.target.id === b.id
        }
        ghost={ghost}
        onPointerDown={ghost ? undefined : onEntryDown}
        onResizeDown={ghost ? undefined : onResizeDown}
        onEnter={ghost ? undefined : onEnter}
        onLeave={ghost ? undefined : onLeave}
        onContextMenu={ghost ? undefined : onEntryMenu}
      />
    );
  };

  const band = gesture?.kind === "band" ? gesture : null;

  return (
    <div className="calendar">
      <div className="cal-scroll" ref={scrollRef}>
        <div
          className="cal-head"
          style={{ gridTemplateColumns: `${GUTTER}px repeat(7, ${colW}px)` }}
        >
          <div className="cal-corner">
            <span className="muted small">{Math.round(zoom * 100)} %</span>
          </div>
          {days.map((d) => {
            const over =
              goals.kcal !== null && (projected.get(d)?.kcal ?? 0) > goals.kcal;
            return (
              <button
                key={d}
                className={`cal-day-head${d === todayDay ? " today" : ""}${d === hoveredDay ? " hovered" : ""}${over ? " over" : ""}`}
                onContextMenu={(e) => onPeriodMenu(e, d)}
                onClick={() => openSummary("day", d)}
                onPointerEnter={() => hoverDay(d)}
                onPointerLeave={() => hoverDay(null)}
                title="Bilan du jour · clic droit pour répéter"
              >
                <span className="wd">{formatWeekday(d)}</span>
                <span className="dn">{formatShort(d)}</span>
                {over && (
                  <span
                    className="badge-over"
                    title="Objectif énergétique dépassé"
                  >
                    !
                  </span>
                )}
                {(dayNotes.get(d)?.length ?? 0) > 0 && (
                  <span
                    role="button"
                    className="badge-note"
                    title={dayNotes
                      .get(d)!
                      .map((n) => `• ${n.content}`)
                      .join("\n")}
                    onClick={(e) => {
                      e.stopPropagation(); // not the day's bilan
                      openNotes(d);
                    }}
                  >
                    <Icon name="note" size={11} />
                    {dayNotes.get(d)!.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div
          className="cal-content"
          ref={contentRef}
          style={{ height: layout.total, width: GUTTER + 7 * colW }}
          onPointerDown={onContentDown}
          onPointerMove={(e) => {
            if (!gesture) lastSlot.current = slotAt(e.clientX, e.clientY);
          }}
          onContextMenu={onSlotMenu}
          onAuxClick={(e) => e.preventDefault()}
        >
          <div className="cal-hours" style={{ width: GUTTER }}>
            {HOURS.map((h) => {
              const busy = layout.busy[h];
              return (
                <span
                  key={h}
                  className={busy ? "busy" : "quiet"}
                  style={{ top: layout.hourTop[h], height: layout.hourH[h] }}
                >
                  {busy || h % 3 === 0
                    ? `${String(h).padStart(2, "0")}:00`
                    : ""}
                </span>
              );
            })}
          </div>
          {HOURS.map((h) => (
            <div
              key={h}
              className={`hour-row${layout.busy[h] ? " busy" : ""}`}
              style={{
                top: layout.hourTop[h],
                height: layout.hourH[h],
                left: GUTTER,
              }}
            />
          ))}
          {days.map((d, i) => (
            <div
              key={d}
              className={`cal-col${d === todayDay ? " today" : ""}${d === hoveredDay ? " hovered" : ""}${dropTarget?.day === d ? " drop" : ""}`}
              data-day={d}
              style={{ left: GUTTER + i * colW, width: colW }}
            />
          ))}

          {days.includes(todayDay) && (
            <div
              className="now-line"
              style={{
                top: yOf(layout, nowMinutes),
                left: GUTTER + days.indexOf(todayDay) * colW,
                width: colW,
              }}
            />
          )}

          {dropTarget && (
            <div
              className="drop-preview"
              style={{
                top: yOf(layout, dropTarget.minutes),
                left: GUTTER + days.indexOf(dropTarget.day) * colW + 3,
                width: colW - 6,
              }}
            >
              <span>
                {formatTime(dropTarget.minutes)} · {dropTarget.label}
              </span>
            </div>
          )}

          {[...layout.boxes.values()].map((b) => renderEntry(b))}
          {gesture?.kind === "move" &&
            !gesture.overMeals &&
            gesture.ids
              .map((id) => layout.boxes.get(id))
              .filter((b): b is Box => !!b)
              .map((b) => renderEntry(b, true))}

          {band && (
            <div
              className={`band band-${band.mode}`}
              style={{
                left: Math.min(band.x0, band.x1),
                top: Math.min(band.y0, band.y1),
                width: Math.abs(band.x1 - band.x0),
                height: Math.abs(band.y1 - band.y0),
              }}
            />
          )}
        </div>

        <div
          className="cal-foot"
          style={{
            gridTemplateColumns: `${GUTTER}px repeat(7, ${colW}px)`,
            width: GUTTER + 7 * colW,
          }}
        >
          <button
            className="cal-foot-week"
            onContextMenu={(e) => onPeriodMenu(e)}
            title="Bilan de la semaine · clic droit pour répéter"
            onClick={() => openSummary("week", weekStart)}
          >
            <span className="muted tiny">Semaine</span>
            <strong>{fmt(weekTotal.kcal / 1000, 1)}k</strong>
          </button>
          {days.map((d) => {
            const t = projected.get(d)!;
            const goal = goals.kcal;
            const ratio = goal ? t.kcal / goal : 0;
            const changed = t !== (totals.get(d) ?? EMPTY);
            return (
              <button
                key={d}
                className={`cal-foot-day${goal !== null && t.kcal > goal ? " over" : ""}${changed ? " projected" : ""}${d === hoveredDay ? " hovered" : ""}`}
                onContextMenu={(e) => onPeriodMenu(e, d)}
                onClick={() => openSummary("day", d)}
                onPointerEnter={() => hoverDay(d)}
                onPointerLeave={() => hoverDay(null)}
                title="Bilan du jour · clic droit pour répéter"
              >
                <span className="row">
                  <strong>{fmt(t.kcal)}</strong>
                  <span className="muted tiny">
                    {goal !== null ? `/ ${fmt(goal)} kcal` : "kcal"}
                  </span>
                </span>
                <span className="meter">
                  <span style={{ width: `${Math.min(100, ratio * 100)}%` }} />
                </span>
                <span className="muted tiny">
                  P {fmt(t.protein)} · G {fmt(t.carbs)} · L {fmt(t.fat)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {repeatDays && (
        <RepeatModal days={repeatDays} onClose={() => setRepeatDays(null)} />
      )}
      {menu && (
        <ContextMenu
          x={menu.x}
          y={menu.y}
          items={menuItems(menu)}
          onClose={() => setMenu(null)}
        />
      )}
      {(gesture?.kind === "move" ||
        gesture?.kind === "resize" ||
        gesture?.kind === "band") && (
        <div className="gesture-hint">
          {gesture.kind === "move" &&
            (gesture.overMeals
              ? "Relâcher pour créer un repas"
              : `${gesture.duplicate ? "Dupliquer" : "Déplacer"} ${gesture.ids.length} élément(s) → ${formatWeekday(gesture.target.day)} ${formatTime(gesture.target.minutes)} · Alt : dupliquer`)}
          {gesture.kind === "resize" && `Portion × ${fmt(gesture.factor, 2)}`}
          {gesture.kind === "band" &&
            {
              replace: "Sélection",
              add: "Ajouter (Maj)",
              subtract: "Retirer (Alt)",
              toggle: "Inverser (Ctrl)",
            }[gesture.mode]}
          <span className="muted"> · Échap pour annuler</span>
        </div>
      )}
    </div>
  );
}
