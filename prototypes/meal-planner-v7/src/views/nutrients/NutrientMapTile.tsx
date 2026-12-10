// Secondary view: nutrient map of the displayed week (7 days x 8 nutrients).
// Each cell is coloured by value / daily target: pale (far below), green
// (close to the target), red (above).
//
// Linking:  hovering a cell highlights its day in the calendar (and the column
//           of the hovered day / entry is highlighted here); selected days are
//           outlined; a click selects the entries of the day (Shift: add).
// Direct manipulation: drag the target of a row left / right to change it
//           (own pointer events + pointer capture, committed on release,
//           Escape cancels); the over-limit feedback of the calendar follows.

import { useMemo, useState } from "react";
import { Tile } from "../../components/Tile";
import { selectDay } from "../../stores/actionCreators";
import { dayTotal, totalsByDay } from "../../stores/selectors";
import { useAppStore } from "../../stores/store";
import type { DayString, NutrientKey } from "../../types";
import {
  formatShort,
  formatWeekday,
  splitDate,
  today,
  weekDays,
} from "../../utils/dates";
import { fmt, MINIMUMS, NUTRIENTS } from "../../utils/nutrition";

const SHORT: Record<NutrientKey, string> = {
  kcal: "Énergie",
  protein: "Protéines",
  carbs: "Glucides",
  sugars: "Sucres",
  fat: "Lipides",
  saturatedFat: "Saturés",
  fiber: "Fibres",
  sodium: "Sodium",
};
// Pixels of drag per unit of target, per nutrient (finer for sodium).
const STEP: Record<NutrientKey, number> = {
  kcal: 10,
  protein: 1,
  carbs: 2,
  sugars: 1,
  fat: 1,
  saturatedFat: 1,
  fiber: 1,
  sodium: 0.1,
};

// Colour of a cell from value / target.
function cellColor(ratio: number | null): string {
  if (ratio === null) return "var(--panel-2)";
  if (ratio > 1)
    return `color-mix(in srgb, var(--danger) ${Math.min(85, 35 + (ratio - 1) * 120)}%, white)`;
  return `color-mix(in srgb, var(--accent) ${Math.round(8 + ratio * 62)}%, white)`;
}

export function NutrientMapTile() {
  const dispatch = useAppStore((s) => s.dispatch);
  const calendar = useAppStore((s) => s.calendar);
  const foods = useAppStore((s) => s.catalog.foods);
  const goals = useAppStore((s) => s.goals);
  const weekStart = useAppStore((s) => s.ui.weekStart);
  const highlighted = useAppStore((s) => {
    const h = s.selection.hoveredElement;
    if (h?.kind === "day") return h.date;
    if (h?.kind === "entry" && s.calendar[h.id])
      return splitDate(s.calendar[h.id].date).day;
    return null;
  });
  const selectedDays = useAppStore((s) =>
    s.selection.ids
      .map((id) => s.calendar[id] && splitDate(s.calendar[id].date).day)
      .filter(Boolean)
      .join(","),
  );
  // Transient: target being dragged (not in the store before the release).
  const [drag, setDrag] = useState<{ key: NutrientKey; value: number } | null>(
    null,
  );

  const days = useMemo(() => weekDays(weekStart), [weekStart]);
  const totals = useMemo(() => totalsByDay(calendar, foods), [calendar, foods]);
  const selected = new Set(selectedDays.split(","));
  const goalOf = (k: NutrientKey) => (drag?.key === k ? drag.value : goals[k]);

  const hover = (d: DayString | null) =>
    dispatch({
      type: "selection/hovered",
      payload: { hovered: d ? { kind: "day", date: d } : null },
    });

  const onGoalDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    key: NutrientKey,
  ) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const x0 = e.clientX;
    const start = goals[key] ?? (key === "kcal" ? 2000 : 50);
    const step = STEP[key];
    let value = start;
    let moved = false;
    const move = (ev: PointerEvent) => {
      if (Math.abs(ev.clientX - x0) > 2) moved = true;
      value = Math.max(
        0,
        Math.round((start + (ev.clientX - x0) * step) / step) * step,
      );
      value = Math.round(value * 10) / 10;
      setDrag({ key, value });
    };
    const end = (commit: boolean) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("keydown", key_, true);
      setDrag(null);
      if (commit && moved)
        dispatch({ type: "goals/updated", payload: { [key]: value } });
    };
    const up = () => end(true);
    const key_ = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.stopPropagation();
        end(false);
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("keydown", key_, true);
  };

  return (
    <Tile
      tile="nutrientMap"
      title="Carte des nutriments"
      subtitle={`Semaine du ${formatShort(weekStart)} · % de l'objectif quotidien`}
    >
      <div
        className="nmap"
        style={{ gridTemplateColumns: `62px repeat(7, 1fr) 52px` }}
      >
        <span />
        {days.map((d) => (
          <button
            key={d}
            className={`nmap-day${d === highlighted ? " hl" : ""}${selected.has(d) ? " sel" : ""}${d === today() ? " today" : ""}`}
            onPointerEnter={() => hover(d)}
            onPointerLeave={() => hover(null)}
            onClick={(e) => selectDay(d, e.shiftKey)}
            title={`${formatWeekday(d)} ${formatShort(d)} : sélectionner la journée (Maj : ajouter)`}
          >
            {formatWeekday(d).slice(0, 2)}
          </button>
        ))}
        <span
          className="nmap-goal-head"
          title="Objectif quotidien : glisser pour le modifier"
        >
          Obj.
        </span>

        {NUTRIENTS.map(({ key, unit }) => {
          const goal = goalOf(key);
          return (
            <div key={key} className="nmap-row">
              <span className="nmap-label">{SHORT[key]}</span>
              {days.map((d) => {
                const v = dayTotal(totals, d)[key];
                const raw = goal ? v / goal : null;
                // Minimums (protein, fiber): above the target is good, so it stays green.
                const ratio =
                  raw !== null && MINIMUMS.includes(key)
                    ? Math.min(1, raw)
                    : raw;
                return (
                  <button
                    key={d}
                    className={`nmap-cell${d === highlighted ? " hl" : ""}${selected.has(d) ? " sel" : ""}${ratio !== null && ratio > 1 ? " over" : ""}`}
                    style={{
                      background: v === 0 ? undefined : cellColor(ratio),
                    }}
                    onPointerEnter={() => hover(d)}
                    onPointerLeave={() => hover(null)}
                    onClick={(e) => selectDay(d, e.shiftKey)}
                    title={`${SHORT[key]} ${formatWeekday(d)} : ${fmt(v, key === "sodium" ? 2 : 0)} ${unit}${goal ? ` / ${fmt(goal, 1)} (${Math.round((v / goal) * 100)} %)` : ""}`}
                  >
                    {v > 0 && raw !== null ? Math.round(raw * 100) : ""}
                  </button>
                );
              })}
              <button
                className={`nmap-goal${drag?.key === key ? " dragging" : ""}`}
                onPointerDown={(e) => onGoalDown(e, key)}
                title="Glisser à gauche / à droite pour changer l'objectif"
              >
                {goal === null ? "–" : fmt(goal, key === "sodium" ? 1 : 0)}
              </button>
            </div>
          );
        })}
      </div>
      <div className="nmap-legend">
        <span>
          <i style={{ background: cellColor(0.3) }} /> loin
        </span>
        <span>
          <i style={{ background: cellColor(0.95) }} /> proche
        </span>
        <span>
          <i style={{ background: cellColor(1.3) }} /> dépassé
        </span>
        <span className="muted">· glisser « Obj. » pour ajuster</span>
      </div>
    </Tile>
  );
}
