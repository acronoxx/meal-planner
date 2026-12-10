// Side panel (secondary view): the entries selected in the calendar, their
// foods and portions, and the total of the selection against the daily goals.
// Shown or hidden from the toolbar or with the S key (one side panel at a time,
// like help and history).
//
// Linking:  follows the calendar selection; hovering an entry here highlights
//           it in the calendar, and the entry hovered in the calendar (or the
//           food hovered in the catalog) is highlighted here.
// Direct manipulation: drag the portion slider of a food (own pointer events +
//           pointer capture, snapped to 5 g). The entry grows or shrinks live
//           in the calendar (transient state: portionPreview.ts); one store
//           action on release (one undo step); Escape cancels.

import { useEffect, useMemo, useRef, useState } from "react";
import { FoodIcon } from "../../components/FoodIcon";
import { Icon } from "../../components/Icon";
import { NutrientBars } from "../../components/NutrientBars";
import { Tile } from "../../components/Tile";
import {
  deleteEntries,
  openMealEditor,
  removeItem,
  setItemQty,
  showDetails,
} from "../../stores/actionCreators";
import { selectedEntries, selectionTotals } from "../../stores/selectors";
import { useAppStore } from "../../stores/store";
import type { Entry, Food, MealItem } from "../../types";
import {
  formatShort,
  formatTime,
  formatWeekday,
  splitDate,
} from "../../utils/dates";
import { entryLook } from "../../utils/entryLook";
import { entryNutrients, fmt, itemNutrients } from "../../utils/nutrition";
import {
  previewedEntry,
  setPortionPreview,
  usePortionPreview,
} from "./portionPreview";

const MAX_SHOWN = 30;
const STEP = 5; // g or mL

export function SelectionPanel() {
  const calendar = useAppStore((s) => s.calendar);
  const foods = useAppStore((s) => s.catalog.foods);
  const ids = useAppStore((s) => s.selection.ids);
  const goals = useAppStore((s) => s.goals);
  const preview = usePortionPreview();

  const entries = useMemo(
    () =>
      selectedEntries(calendar, ids).sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
    [calendar, ids],
  );
  const total = useMemo(
    () =>
      selectionTotals(
        entries.map((e) => previewedEntry(e, preview)),
        foods,
      ),
    [entries, foods, preview],
  );

  return (
    <Tile
      tile="selection"
      title="Sélection"
      subtitle={
        entries.length === 0
          ? "Aucune entrée sélectionnée"
          : `${entries.length} entrée${entries.length > 1 ? "s" : ""} · ${fmt(total.kcal)} kcal`
      }
      actions={
        entries.length > 0 && (
          <>
            <button
              className="icon-btn"
              onClick={() => openMealEditor(null, ids)}
              title="Créer un repas avec la sélection (Ctrl G)"
              aria-label="Créer un repas avec la sélection"
            >
              <Icon name="pot" size={14} />
            </button>
            <button
              className="icon-btn danger"
              onClick={() => deleteEntries(ids)}
              title="Supprimer la sélection (Suppr)"
              aria-label="Supprimer la sélection"
            >
              <Icon name="trash" size={14} />
            </button>
          </>
        )
      }
    >
      {entries.length === 0 ? (
        <div className="empty">
          <p className="muted small">
            Sélectionnez des entrées dans le calendrier : clic, Maj + clic, ou
            rectangle dans le vide.
          </p>
        </div>
      ) : (
        <>
          <h3>Total (part de l'objectif quotidien)</h3>
          <NutrientBars total={total} goals={goals} />
          <h3>
            Portions <span className="muted small">· glisser pour ajuster</span>
          </h3>
          <div className="sel-entries">
            {entries.slice(0, MAX_SHOWN).map((e) => (
              <SelectedEntry key={e.id} entry={e} foods={foods} />
            ))}
            {entries.length > MAX_SHOWN && (
              <p className="muted small">
                … et {entries.length - MAX_SHOWN} autres
              </p>
            )}
          </div>
          <button
            className="btn wide sel-footer"
            onClick={() => showDetails(null)}
          >
            Voir le détail (Entrée)
          </button>
        </>
      )}
    </Tile>
  );
}

function SelectedEntry({
  entry,
  foods,
}: {
  entry: Entry;
  foods: Record<string, Food>;
}) {
  const dispatch = useAppStore((s) => s.dispatch);
  const meals = useAppStore((s) => s.meals);
  const hovered = useAppStore((s) => s.selection.hoveredElement);
  const preview = usePortionPreview();
  const shown = previewedEntry(entry, preview);
  const { day, minutes } = splitDate(entry.date);
  const look = entryLook(entry, foods, meals);
  const isHovered = hovered?.kind === "entry" && hovered.id === entry.id;

  return (
    <div
      className={`sel-entry${isHovered ? " hovered" : ""}`}
      style={{ ["--c" as string]: look.color }}
      onPointerEnter={() =>
        dispatch({
          type: "selection/hovered",
          payload: { hovered: { kind: "entry", id: entry.id } },
        })
      }
      onPointerLeave={() =>
        dispatch({ type: "selection/hovered", payload: { hovered: null } })
      }
    >
      <div className="sel-entry-head">
        <FoodIcon
          image={look.image}
          name={look.label}
          color={look.color}
          size={24}
        />
        <span className="sel-entry-title">
          <strong>{look.label}</strong>
          <span className="muted tiny">
            {formatWeekday(day)} {formatShort(day)} · {formatTime(minutes)}
          </span>
        </span>
        <span className="sel-entry-kcal">
          {fmt(entryNutrients(shown, foods).kcal)} kcal
        </span>
      </div>
      {entry.items.map((it) => (
        <ItemRow
          key={it.id}
          entryId={entry.id}
          item={it}
          food={foods[it.foodId]}
          linked={hovered?.kind === "food" && hovered.id === it.foodId}
        />
      ))}
    </div>
  );
}

function ItemRow({
  entryId,
  item,
  food,
  linked,
}: {
  entryId: string;
  item: MealItem;
  food: Food | undefined;
  linked: boolean;
}) {
  const preview = usePortionPreview();
  const qty =
    preview?.entryId === entryId && preview.itemId === item.id
      ? preview.qty
      : item.qty;
  const unit = food?.unit ?? "g";
  return (
    <div className={`sel-item${linked ? " linked" : ""}`}>
      <span className="sel-item-name" title={food?.name}>
        {food?.name ?? "Aliment inconnu"}
      </span>
      <PortionSlider
        entryId={entryId}
        itemId={item.id}
        qty={item.qty}
        label={food?.name ?? "l'aliment"}
      />
      <span className="sel-item-qty">
        {fmt(qty)} {unit}
        <span className="muted tiny">
          {food ? `${fmt(itemNutrients(food, qty).kcal)} kcal` : ""}
        </span>
      </span>
      <button
        className="icon-btn"
        onClick={() => removeItem(entryId, item.id)}
        aria-label={`Retirer ${food?.name ?? "cet aliment"}`}
        title="Retirer de l'entrée"
      >
        <Icon name="x" size={12} />
      </button>
    </div>
  );
}

// Portion slider with our own pointer events: press on the track, drag, release.
function PortionSlider({
  entryId,
  itemId,
  qty,
  label,
}: {
  entryId: string;
  itemId: string;
  qty: number;
  label: string;
}) {
  const preview = usePortionPreview();
  const track = useRef<HTMLDivElement>(null);
  const pointerId = useRef<number | null>(null);
  // Range of the slider, frozen during the drag (null = no drag in progress).
  const [frozen, setFrozen] = useState<number | null>(null);
  const range = frozen ?? Math.max(300, Math.ceil((qty * 2) / 100) * 100);
  const mine = preview?.entryId === entryId && preview.itemId === itemId;
  const value = mine ? preview.qty : qty;

  const qtyAt = (clientX: number, max: number) => {
    const r = track.current!.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    return Math.max(STEP, Math.round((ratio * max) / STEP) * STEP);
  };

  const stop = () => {
    const el = track.current;
    const id = pointerId.current;
    pointerId.current = null;
    setFrozen(null);
    setPortionPreview(null);
    if (id !== null && el?.hasPointerCapture(id)) el.releasePointerCapture(id);
  };

  // Escape cancels the drag: nothing reaches the store.
  const dragging = frozen !== null;
  const stopRef = useRef(stop);
  useEffect(() => {
    stopRef.current = stop;
  });
  useEffect(() => {
    if (!dragging) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation(); // does not clear the calendar selection
      stopRef.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [dragging]);

  return (
    <div
      ref={track}
      className={`portion${dragging ? " dragging" : ""}`}
      role="slider"
      tabIndex={0}
      aria-label={`Portion de ${label}`}
      aria-valuemin={STEP}
      aria-valuemax={range}
      aria-valuenow={value}
      title="Glisser pour changer la portion · flèches : ±5 (Maj : ±50)"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.focus();
        pointerId.current = e.pointerId;
        setFrozen(range);
        setPortionPreview({ entryId, itemId, qty: qtyAt(e.clientX, range) });
      }}
      onPointerMove={(e) => {
        if (frozen === null || pointerId.current !== e.pointerId) return;
        const next = qtyAt(e.clientX, frozen);
        if (!mine || preview.qty !== next)
          setPortionPreview({ entryId, itemId, qty: next });
      }}
      onPointerUp={() => {
        if (frozen === null) return;
        const next = mine ? preview.qty : qty;
        stop();
        // The only store update of the gesture (one undo step).
        if (next !== qty) setItemQty(entryId, itemId, next);
      }}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        const d =
          e.key === "ArrowRight" || e.key === "ArrowUp"
            ? 1
            : e.key === "ArrowLeft" || e.key === "ArrowDown"
              ? -1
              : 0;
        if (!d) return;
        e.preventDefault();
        e.stopPropagation(); // the arrows would move the entries in the calendar
        setItemQty(entryId, itemId, qty + d * (e.shiftKey ? 50 : STEP));
      }}
    >
      <span className="portion-track">
        <span
          className="portion-fill"
          style={{ width: `${Math.min(100, (value / range) * 100)}%` }}
        />
      </span>
      <span
        className="portion-thumb"
        style={{ left: `${Math.min(100, (value / range) * 100)}%` }}
      />
    </div>
  );
}
