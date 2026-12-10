// Pop-up "Bilan" (from v5): energy against the target, distribution over the
// period, nutrients and a suggestion, for a day, a week, a month or a year.
// The period shown is local state of the pop-up (it does not move the calendar).

import { useMemo, useState } from "react";
import { Icon } from "../../components/Icon";
import { Modal } from "../../components/Modal";
import { NutrientBars } from "../../components/NutrientBars";
import { notesByDay, sumTotals, totalsByDay } from "../../stores/selectors";
import { openNotes } from "../../stores/actionCreators";
import { useAppStore } from "../../stores/store";
import type { DayString, Goals, NutrientKey, Nutrients } from "../../types";
import {
  addDays,
  formatLong,
  formatMonth,
  formatShort,
  formatTime,
  formatWeekday,
  mondayOf,
  parseDay,
  splitDate,
  toDay,
  weekDays,
} from "../../utils/dates";
import { entryLook } from "../../utils/entryLook";
import { EMPTY, entryNutrients, fmt } from "../../utils/nutrition";

export type Period = "day" | "week" | "month" | "year";

const PERIODS: { key: Period; label: string }[] = [
  { key: "day", label: "Jour" },
  { key: "week", label: "Semaine" },
  { key: "month", label: "Mois" },
  { key: "year", label: "Année" },
];
const MONTHS = [
  "Jan",
  "Fév",
  "Mar",
  "Avr",
  "Mai",
  "Juin",
  "Juil",
  "Août",
  "Sep",
  "Oct",
  "Nov",
  "Déc",
];

function daysOfMonth(ref: DayString): DayString[] {
  const d = parseDay(ref);
  const n = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return Array.from({ length: n }, (_, i) =>
    toDay(new Date(d.getFullYear(), d.getMonth(), i + 1, 12)),
  );
}

// Sub-periods drawn as bars: hours→none, week→7 days, month→weeks, year→months.
function buckets(
  period: Period,
  ref: DayString,
): { label: string; days: DayString[] }[] {
  if (period === "week")
    return weekDays(mondayOf(ref)).map((d) => ({
      label: formatWeekday(d),
      days: [d],
    }));
  if (period === "month") {
    const days = daysOfMonth(ref);
    const out: { label: string; days: DayString[] }[] = [];
    for (let i = 0; i < days.length; i += 7)
      out.push({ label: `S${out.length + 1}`, days: days.slice(i, i + 7) });
    return out;
  }
  if (period === "year") {
    const y = parseDay(ref).getFullYear();
    return MONTHS.map((label, m) => ({
      label,
      days: daysOfMonth(toDay(new Date(y, m, 1, 12))),
    }));
  }
  return [];
}

function shift(period: Period, ref: DayString, n: number): DayString {
  if (period === "day") return addDays(ref, n);
  if (period === "week") return addDays(ref, 7 * n);
  const d = parseDay(ref);
  if (period === "month")
    return toDay(new Date(d.getFullYear(), d.getMonth() + n, 1, 12));
  return toDay(new Date(d.getFullYear() + n, 0, 1, 12));
}

function title(period: Period, ref: DayString) {
  if (period === "day") return formatLong(ref);
  if (period === "week") {
    const m = mondayOf(ref);
    return `${formatShort(m)} – ${formatShort(addDays(m, 6))}`;
  }
  if (period === "month") return formatMonth(ref);
  return String(parseDay(ref).getFullYear());
}

function scaleGoals(goals: Goals, n: number): Goals {
  const out = { ...goals };
  for (const k of Object.keys(out) as NutrientKey[])
    out[k] = goals[k] === null ? null : goals[k]! * n;
  return out;
}

type Props = {
  initialPeriod: Period;
  initialDay: DayString;
  onClose: () => void;
};

export function SummaryModal({ initialPeriod, initialDay, onClose }: Props) {
  const calendar = useAppStore((s) => s.calendar);
  const foods = useAppStore((s) => s.catalog.foods);
  const meals = useAppStore((s) => s.meals);
  const goals = useAppStore((s) => s.goals);
  const notes = useAppStore((s) => s.notes);
  const [period, setPeriod] = useState<Period>(initialPeriod);
  const [ref, setRef] = useState<DayString>(initialDay);

  const byDay = useMemo(() => totalsByDay(calendar, foods), [calendar, foods]);
  const days = useMemo(
    () =>
      period === "day"
        ? [ref]
        : period === "week"
          ? weekDays(mondayOf(ref))
          : period === "month"
            ? daysOfMonth(ref)
            : buckets("year", ref).flatMap((b) => b.days),
    [period, ref],
  );
  const total: Nutrients = useMemo(() => sumTotals(byDay, days), [byDay, days]);
  const target = scaleGoals(goals, days.length);
  const percent = target.kcal
    ? Math.round((total.kcal / Math.max(1, target.kcal)) * 100)
    : null;
  const bars = buckets(period, ref).map((b) => ({
    ...b,
    kcal: sumTotals(byDay, b.days).kcal,
    goal: (goals.kcal ?? 0) * b.days.length,
  }));
  const maxBar = Math.max(1, ...bars.map((b) => Math.max(b.kcal, b.goal)));

  const entries = useMemo(
    () =>
      Object.values(calendar)
        .filter((e) => days.includes(splitDate(e.date).day))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [calendar, days],
  );

  // Suggestion (same rules as v5).
  const proteinGap =
    target.protein !== null ? target.protein - total.protein : 0;
  const sugarHeavy = useMemo(() => {
    let best: { name: string; sugars: number } | null = null;
    for (const e of entries)
      for (const it of e.items) {
        const f = foods[it.foodId];
        if (f && (!best || f.sugars_100 > best.sugars))
          best = { name: f.name, sugars: f.sugars_100 };
      }
    return best;
  }, [entries, foods]);
  const suggestion =
    total.kcal === 0
      ? "Rien de planifié sur cette période. Glisse des aliments depuis le catalogue vers le calendrier."
      : proteinGap > 8
        ? `Il manque environ ${fmt(proteinGap)} g de protéines pour atteindre l'objectif. Ajoute du poisson, des œufs, des légumineuses ou du yaourt nature.`
        : percent !== null && percent > 110
          ? `L'apport énergétique dépasse l'objectif. Réduis légèrement les portions${sugarHeavy ? `, notamment ${sugarHeavy.name.toLocaleLowerCase("fr")}` : ""}, et ajoute des légumes.`
          : "Le rythme est proche de l'objectif. Continue avec des portions régulières et une bonne variété de légumes.";

  return (
    <Modal
      onClose={onClose}
      width={960}
      eyebrow={
        {
          day: "Bilan quotidien",
          week: "Bilan sur 7 jours",
          month: "Bilan du mois",
          year: "Bilan de l'année",
        }[period]
      }
      title={<span className="capitalize">{title(period, ref)}</span>}
      actions={
        <>
          <button
            className="icon-btn"
            onClick={() => setRef(shift(period, ref, -1))}
            aria-label="Période précédente"
          >
            <Icon name="left" />
          </button>
          <button
            className="icon-btn"
            onClick={() => setRef(shift(period, ref, 1))}
            aria-label="Période suivante"
          >
            <Icon name="right" />
          </button>
        </>
      }
    >
      <div className="summary-layout">
        <section>
          <div className="segmented" role="tablist">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                role="tab"
                aria-selected={period === p.key}
                onClick={() => setPeriod(p.key)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="energy-card">
            <div>
              <p>Énergie consommée</p>
              <p className="energy-value">
                {fmt(total.kcal)}
                <span>
                  {" "}
                  / {target.kcal !== null ? fmt(target.kcal) : "–"} kcal
                </span>
              </p>
              {period !== "day" && (
                <p className="small">
                  Moyenne : {fmt(total.kcal / days.length)} kcal / jour
                </p>
              )}
            </div>
            <div
              className={`ring${percent !== null && percent > 100 ? " over" : ""}`}
              style={{ ["--p" as string]: Math.min(100, percent ?? 0) }}
            >
              <span>{percent !== null ? `${percent} %` : "–"}</span>
            </div>
          </div>

          {period === "day" ? (
            <>
              <h3>Repas de la journée</h3>
              {entries.length === 0 ? (
                <p className="muted small">Aucune entrée.</p>
              ) : (
                <ul className="day-entries">
                  {entries.slice(0, 6).map((e) => {
                    const look = entryLook(e, foods, meals);
                    return (
                      <li key={e.id} style={{ ["--c" as string]: look.color }}>
                        <span className="muted">
                          {formatTime(splitDate(e.date).minutes)}
                        </span>
                        <span className="name">{look.label}</span>
                        <strong>
                          {fmt(entryNutrients(e, foods).kcal)} kcal
                        </strong>
                      </li>
                    );
                  })}
                  {entries.length > 6 && (
                    <li className="more">+ {entries.length - 6} autres</li>
                  )}
                </ul>
              )}
            </>
          ) : (
            <>
              <h3>
                {
                  {
                    week: "Objectif vs réalité",
                    month: "Répartition par semaine du mois",
                    year: "Répartition par mois",
                  }[period]
                }
              </h3>
              <div className="summary-bars">
                {bars.map((b) => (
                  <button
                    key={b.label + b.days[0]}
                    className={`summary-bar${goals.kcal !== null && b.kcal > b.goal ? " over" : ""}`}
                    title={`${fmt(b.kcal)} / ${fmt(b.goal)} kcal`}
                    onClick={() => {
                      // Zoom into the bar: week -> day, month -> week, year -> month.
                      setPeriod(
                        period === "week"
                          ? "day"
                          : period === "month"
                            ? "week"
                            : "month",
                      );
                      setRef(b.days[0]);
                    }}
                  >
                    <span className="track">
                      {goals.kcal !== null && (
                        <i
                          className="goal"
                          style={{ bottom: `${(b.goal / maxBar) * 100}%` }}
                        />
                      )}
                      <span
                        className="fill"
                        style={{ height: `${(b.kcal / maxBar) * 100}%` }}
                      />
                    </span>
                    <span className="lbl">{b.label}</span>
                  </button>
                ))}
              </div>
              <p className="muted tiny">
                Trait : objectif de la période · cliquer une barre pour la
                détailler
              </p>
            </>
          )}
        </section>
        <section>
          {period === "day" && (
            <>
              <h3>Notes</h3>
              {(notesByDay(notes).get(ref) ?? []).length === 0 ? (
                <button className="link" onClick={() => openNotes(ref)}>
                  Ajouter une note pour ce jour
                </button>
              ) : (
                <ul className="day-notes">
                  {notesByDay(notes)
                    .get(ref)!
                    .map((n) => (
                      <li key={n.id}>{n.content}</li>
                    ))}
                </ul>
              )}
            </>
          )}
          <h3>Nutriments</h3>
          <NutrientBars
            total={total.kcal === 0 ? EMPTY : total}
            goals={target}
          />

          <div className="suggestion">
            <strong>
              <Icon name="sparkles" /> Suggestion
            </strong>
            <p>{suggestion}</p>
          </div>
        </section>
      </div>
    </Modal>
  );
}
