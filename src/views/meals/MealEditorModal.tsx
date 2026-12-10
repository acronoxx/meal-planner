// Pop-up: create or edit a meal (a named group of foods).
// The foods can come from the selected calendar entries, be chosen with the
// search, or both. Name, colour and icon (one of the app's OpenMoji) are free.
// The draft is local state; the store is only updated by "Enregistrer".

import { useEffect, useMemo, useState } from "react";
import { FoodIcon } from "../../components/FoodIcon";
import { Icon } from "../../components/Icon";
import { Modal } from "../../components/Modal";
import { catalogOrder, searchCatalog } from "../../services/catalogSearch";
import { saveMeal, type MealDraft } from "../../stores/actionCreators";
import { selectedEntries } from "../../stores/selectors";
import { useAppStore } from "../../stores/store";
import type { DayString } from "../../types";
import { MEAL_PALETTE, groupColor } from "../../utils/colors";
import { formatShort, formatWeekday, today, weekDays } from "../../utils/dates";
import { ICONS, iconUrl } from "../../utils/icons";
import { fmt, itemsNutrients } from "../../utils/nutrition";

type Props = { mealId: string | null; fromIds: string[] };

export function MealEditorModal({ mealId, fromIds }: Props) {
  const dispatch = useAppStore((s) => s.dispatch);
  const foods = useAppStore((s) => s.catalog.foods);
  const meals = useAppStore((s) => s.meals);
  const weekStart = useAppStore((s) => s.ui.weekStart);
  const existing = mealId ? meals[mealId] : undefined;

  // Initial draft: the meal being edited, or the foods of the selected entries.
  const [draft, setDraft] = useState<MealDraft>(() => {
    if (existing)
      return {
        name: existing.name,
        color: existing.color,
        image: existing.image,
        items: existing.items.map((it) => ({ ...it })),
      };
    const entries = selectedEntries(useAppStore.getState().calendar, fromIds);
    const byFood = new Map<string, number>();
    for (const e of entries)
      for (const it of e.items)
        byFood.set(it.foodId, (byFood.get(it.foodId) ?? 0) + it.qty);
    const items = [...byFood].map(([foodId, qty]) => ({ foodId, qty }));
    const first = foods[items[0]?.foodId ?? ""];
    const n = Object.keys(meals).length;
    return {
      name: "",
      color: MEAL_PALETTE[n % MEAL_PALETTE.length],
      image: first?.image ?? iconUrl("1F372.svg"),
      items,
    };
  });
  const [replace, setReplace] = useState(fromIds.length > 0); // entries -> one meal entry
  const [place, setPlace] = useState(false);
  const days = weekDays(weekStart);
  const [day, setDay] = useState<DayString>(
    days.includes(today()) ? today() : weekStart,
  );
  const [time, setTime] = useState("12:00");

  // Food search (runs in the catalog worker).
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<string[]>([]);
  const tooShort = query.trim().length < 2;
  const results = tooShort ? [] : found; // derived: no setState needed when the query is cleared
  useEffect(() => {
    if (tooShort) return;
    let current = true;
    searchCatalog(query, null).then((r) => {
      if (!current) return;
      const order = catalogOrder();
      const n = Math.min(6, r.total);
      setFound(
        Array.from(
          { length: n },
          (_, i) => order[r.indices ? r.indices[i] : i],
        ),
      );
    });
    return () => {
      current = false;
    };
  }, [query, tooShort]);

  const total = useMemo(
    () =>
      itemsNutrients(
        draft.items.map((it, i) => ({ id: String(i), ...it })),
        foods,
      ),
    [draft.items, foods],
  );
  const set = (patch: Partial<MealDraft>) =>
    setDraft((d) => ({ ...d, ...patch }));
  const addFood = (foodId: string) =>
    set({
      items: draft.items.some((it) => it.foodId === foodId)
        ? draft.items.map((it) =>
            it.foodId === foodId ? { ...it, qty: it.qty + 100 } : it,
          )
        : [...draft.items, { foodId, qty: 100 }],
    });
  const close = () => dispatch({ type: "ui/mealEditorClosed" });

  const submit = () => {
    const [h, m] = time.split(":").map(Number);
    const id = saveMeal(
      mealId,
      { ...draft, name: draft.name || "Repas" },
      {
        replaceIds: replace ? fromIds : [],
        place:
          !replace && place && Number.isFinite(h) && Number.isFinite(m)
            ? { day, minutes: h * 60 + m }
            : undefined,
      },
    );
    if (id) close();
  };

  return (
    <Modal
      onClose={close}
      width={980}
      eyebrow={existing ? "Modifier un repas" : "Composer"}
      title={existing ? existing.name : "Créer un repas"}
      subtitle="Choisis des aliments du calendrier et/ou du catalogue, puis personnalise le repas."
    >
      <div className="meal-editor">
        <section>
          <div className="meal-head" style={{ ["--c" as string]: draft.color }}>
            <span className="meal-preview">
              <img src={draft.image} alt="" width={40} height={40} />
            </span>
            <input
              className="meal-name"
              value={draft.name}
              maxLength={80}
              placeholder="Nom du repas (ex. Petit-déj sportif)"
              onChange={(e) => set({ name: e.target.value })}
              autoFocus
            />
          </div>

          <h3>Couleur</h3>
          <div className="swatches">
            {MEAL_PALETTE.map((c) => (
              <button
                key={c}
                className={c === draft.color ? "swatch-btn on" : "swatch-btn"}
                style={{ background: c }}
                onClick={() => set({ color: c })}
                aria-label={`Couleur ${c}`}
              />
            ))}
            <label
              className="swatch-btn custom"
              title="Couleur personnalisée"
              style={{ background: draft.color }}
            >
              <input
                type="color"
                value={draft.color}
                onChange={(e) => set({ color: e.target.value })}
              />
              +
            </label>
          </div>

          <h3>Icône</h3>
          <div className="icon-grid">
            {ICONS.map(([file, name]) => (
              <button
                key={file}
                className={iconUrl(file) === draft.image ? "on" : ""}
                onClick={() => set({ image: iconUrl(file) })}
                title={name}
                aria-label={name}
              >
                <img
                  src={iconUrl(file)}
                  alt=""
                  width={26}
                  height={26}
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3>Aliments du repas · {fmt(total.kcal)} kcal</h3>
          <label className="search">
            <Icon name="search" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ajouter un aliment du catalogue…"
            />
          </label>
          {results.length > 0 && (
            <div className="pick-results">
              {results.map((id) => {
                const f = foods[id];
                if (!f) return null;
                return (
                  <button key={id} onClick={() => (addFood(id), setQuery(""))}>
                    <FoodIcon
                      image={f.image}
                      name={f.name}
                      color={groupColor(f.group)}
                      size={24}
                    />
                    <span className="food-name">
                      <span>{f.name}</span>
                      {f.brand && <span className="muted">· {f.brand}</span>}
                    </span>
                    <span className="muted tiny">
                      {fmt(f.kcal_100)} kcal/100
                    </span>
                    <Icon name="plus" size={14} />
                  </button>
                );
              })}
            </div>
          )}

          <div className="draft-items">
            {draft.items.length === 0 && (
              <p className="muted small">Aucun aliment pour l'instant.</p>
            )}
            {draft.items.map((it) => {
              const f = foods[it.foodId];
              return (
                <div key={it.foodId} className="item-row">
                  <span className="item-name">
                    {f?.name ?? "Aliment inconnu"}
                  </span>
                  <input
                    type="number"
                    min={5}
                    step={5}
                    value={it.qty}
                    onChange={(e) =>
                      set({
                        items: draft.items.map((x) =>
                          x === it
                            ? { ...x, qty: Math.max(0, Number(e.target.value)) }
                            : x,
                        ),
                      })
                    }
                    aria-label="Quantité"
                  />
                  <span className="muted small">{f?.unit ?? "g"}</span>
                  <span className="muted small kcal">
                    {f ? fmt((f.kcal_100 * it.qty) / 100) : "–"} kcal
                  </span>
                  <button
                    className="icon-btn"
                    onClick={() =>
                      set({ items: draft.items.filter((x) => x !== it) })
                    }
                    aria-label="Retirer"
                  >
                    <Icon name="x" size={12} />
                  </button>
                </div>
              );
            })}
          </div>

          {fromIds.length > 0 && !existing && (
            <label className="check">
              <input
                type="checkbox"
                checked={replace}
                onChange={(e) => setReplace(e.target.checked)}
              />
              Remplacer les {fromIds.length} entrée(s) sélectionnée(s) par ce
              repas dans le calendrier
            </label>
          )}
          {!replace && (
            <div className="place-row">
              <label className="check">
                <input
                  type="checkbox"
                  checked={place}
                  onChange={(e) => setPlace(e.target.checked)}
                />
                Ajouter aussi au calendrier
              </label>
              {place && (
                <>
                  <select
                    value={day}
                    onChange={(e) => setDay(e.target.value)}
                    aria-label="Jour"
                  >
                    {days.map((d) => (
                      <option key={d} value={d}>
                        {formatWeekday(d)} {formatShort(d)}
                      </option>
                    ))}
                  </select>
                  <input
                    type="time"
                    value={time}
                    step={900}
                    onChange={(e) => setTime(e.target.value)}
                    aria-label="Heure"
                  />
                </>
              )}
            </div>
          )}

          <div className="modal-actions">
            <button className="btn ghost" onClick={close}>
              Annuler
            </button>
            <button
              className="btn"
              disabled={draft.items.length === 0}
              onClick={submit}
            >
              {existing ? "Enregistrer" : "Créer le repas"}
            </button>
          </div>
        </section>
      </div>
    </Modal>
  );
}
