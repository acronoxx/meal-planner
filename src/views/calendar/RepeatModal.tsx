import { useMemo, useState } from "react";
import { Modal } from "../../components/Modal";
import { repeatEntries } from "../../stores/actionCreators";
import { useAppStore } from "../../stores/store";
import type { DayString, Entry } from "../../types";
import { addDays, formatLong, formatShort, mondayOf } from "../../utils/dates";
import { MAX_RECORDS } from "../../utils/validate";

// Ignore generated ids when comparing a copy with an existing entry.
function signature(entry: Entry) {
  return JSON.stringify([
    entry.mealId,
    entry.date,
    entry.items.map((item) => [item.foodId, item.qty]),
  ]);
}

function plan(entries: Entry[], source: Entry[], until: DayString) {
  const existing = new Map<string, number>();
  for (const entry of entries) {
    const key = signature(entry);
    existing.set(key, (existing.get(key) ?? 0) + 1);
  }
  const copies: Entry[] = [];
  for (const entry of source) {
    let day = entry.date.slice(0, 10);
    while (true) {
      day = addDays(day, 7);
      if (day.length !== 10 || day > until) break;
      const copy = { ...entry, date: day + entry.date.slice(10) };
      const key = signature(copy);
      const count = existing.get(key) ?? 0;
      if (count) existing.set(key, count - 1);
      else copies.push(copy);
      if (entries.length + copies.length > MAX_RECORDS) return null;
    }
  }
  return copies;
}

type Props = { days: DayString[]; onClose: () => void };

export function RepeatModal({ days, onClose }: Props) {
  const calendar = useAppStore((s) => s.calendar);
  const entries = useMemo(() => Object.values(calendar), [calendar]);
  const source = useMemo(
    () => entries.filter((entry) => days.includes(entry.date.slice(0, 10))),
    [entries, days],
  );
  const week = days.length > 1;
  const last = days[days.length - 1];
  const nextSunday = addDays(last, 7);
  const [until, setUntil] = useState(() =>
    week ? nextSunday : addDays(last, 28),
  );
  const min = addDays(days[0], 7);
  const valid = until.length === 10 && until >= min;
  const endOfWeek = week && valid ? addDays(mondayOf(until), 6) : null;
  const sourceDays = days.filter((day) =>
    source.some((entry) => entry.date.startsWith(day)),
  );
  const copies = useMemo(
    () => (valid ? plan(entries, source, until) : []),
    [entries, source, until, valid],
  );

  return (
    <Modal
      eyebrow="Répétition hebdomadaire"
      title={week ? "Répéter la semaine" : "Répéter la journée"}
      subtitle={
        week
          ? `Du ${formatShort(days[0])} au ${formatShort(last)}`
          : formatLong(days[0])
      }
      width={460}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!copies?.length) return;
          repeatEntries(copies);
          onClose();
        }}
      >
        {week && (
          <p className="small">
            {source.length} {source.length === 1 ? "entrée" : "entrées"} sur{" "}
            {sourceDays.length} {sourceDays.length === 1 ? "jour" : "jours"} à
            répéter du lundi au dimanche.
          </p>
        )}
        <label className="place-row">
          Jusqu’au (inclus)
          <input
            data-initial-focus
            type="date"
            min={min}
            max="9999-12-31"
            required
            value={until}
            onChange={(e) => setUntil(e.target.value)}
          />
        </label>
        {week && (
          <div className="repeat-options">
            <button
              type="button"
              className="chip"
              onClick={() => setUntil(nextSunday)}
            >
              Semaine prochaine uniquement
            </button>
            {endOfWeek && endOfWeek !== until && endOfWeek.length === 10 && (
              <div role="status">
                <p className="small">
                  La dernière semaine s’arrêtera le {formatLong(until)}. Les
                  jours suivants ne seront pas copiés.
                </p>
                <button
                  type="button"
                  className="link"
                  onClick={() => setUntil(endOfWeek)}
                >
                  Compléter jusqu’au dimanche {formatShort(endOfWeek)}
                </button>
              </div>
            )}
          </div>
        )}
        <p className="muted small">
          Chaque semaine, les aliments et repas seront copiés aux mêmes heures,
          avec les mêmes portions. Les copies sont indépendantes. Les notes et
          les entrées déjà présentes restent inchangées.
        </p>
        <p role="status" className="repeat-count">
          {!valid
            ? `Choisissez une date à partir du ${formatLong(min)}.`
            : !copies
              ? "Trop d’entrées pour la sauvegarde. Choisissez une date plus proche."
              : !copies.length
                ? "Aucune nouvelle entrée à ajouter sur cette période."
                : copies.length === 1
                  ? "1 entrée à ajouter"
                  : `${copies.length} entrées à ajouter`}
        </p>
        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>
            Annuler
          </button>
          <button className="btn" disabled={!copies?.length}>
            {week ? "Répéter la semaine" : "Répéter la journée"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
