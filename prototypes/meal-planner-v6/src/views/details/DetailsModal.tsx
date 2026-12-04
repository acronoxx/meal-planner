// Pop-up: details of the selected entries (editable portions), or of the food
// clicked in the catalog. Opened by a click on a food, a double click on an entry.

import { useMemo } from "react";
import { FoodIcon } from "../../components/FoodIcon";
import { Icon } from "../../components/Icon";
import { NutrientBars } from "../../components/NutrientBars";
import { Modal } from "../../components/Modal";
import {
  closeTile,
  deleteEntries,
  quickAddFood,
  removeItem,
  setItemQty,
} from "../../stores/actionCreators";
import { selectedEntries, selectionTotals } from "../../stores/selectors";
import { useAppStore } from "../../stores/store";
import type { Entry, Food, Goals } from "../../types";
import { GROUP_LABELS, groupColor } from "../../utils/colors";
import {
  formatShort,
  formatTime,
  formatWeekday,
  splitDate,
} from "../../utils/dates";
import { entryLook } from "../../utils/entryLook";
import { entryNutrients, fmt, itemNutrients } from "../../utils/nutrition";

export function DetailsModal() {
  const close = () => closeTile("details");
  const calendar = useAppStore((s) => s.calendar);
  const foods = useAppStore((s) => s.catalog.foods);
  const ids = useAppStore((s) => s.selection.ids);
  const inspected = useAppStore((s) =>
    s.ui.inspectedFoodId ? s.catalog.foods[s.ui.inspectedFoodId] : undefined,
  );
  const goals = useAppStore((s) => s.goals);

  const entries = useMemo(
    () =>
      selectedEntries(calendar, ids).sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
    [calendar, ids],
  );
  const total = useMemo(
    () => selectionTotals(entries, foods),
    [entries, foods],
  );

  if (entries.length > 0)
    return (
      <Modal
        onClose={close}
        eyebrow="Détails"
        title={
          entries.length > 1
            ? `${entries.length} entrées sélectionnées`
            : "Entrée sélectionnée"
        }
        subtitle={`${fmt(total.kcal)} kcal au total`}
        actions={
          <button
            className="icon-btn danger"
            onClick={() => deleteEntries(ids)}
            title="Supprimer la sélection (Suppr)"
            aria-label="Supprimer la sélection"
          >
            <Icon name="trash" size={14} />
          </button>
        }
      >
        <div className="entry-list">
          {entries.slice(0, 30).map((e) => (
            <EntryDetail key={e.id} entry={e} foods={foods} />
          ))}
          {entries.length > 30 && (
            <p className="muted small">… et {entries.length - 30} autres</p>
          )}
        </div>
        <h3>Total (part de l'objectif quotidien)</h3>
        <NutrientBars total={total} goals={goals} />
      </Modal>
    );

  if (inspected)
    return <FoodDetail food={inspected} goals={goals} onClose={close} />;

  return (
    <Modal onClose={close} eyebrow="Détails" title="Rien de sélectionné">
      <div className="empty">
        <p className="muted small">
          Cliquez un aliment du catalogue ou une entrée du calendrier.
        </p>
      </div>
    </Modal>
  );
}

function EntryDetail({
  entry,
  foods,
}: {
  entry: Entry;
  foods: Record<string, Food>;
}) {
  const meals = useAppStore((s) => s.meals);
  const { day, minutes } = splitDate(entry.date);
  const look = entryLook(entry, foods, meals);
  return (
    <div className="entry-detail" style={{ ["--c" as string]: look.color }}>
      <div className="entry-detail-head">
        <FoodIcon
          image={look.image}
          name={look.label}
          color={look.color}
          size={28}
        />
        <span>
          <strong>{look.label}</strong>
          <span className="muted small">
            {" "}
            {formatWeekday(day)} {formatShort(day)} · {formatTime(minutes)} ·{" "}
            {fmt(entryNutrients(entry, foods).kcal)} kcal
          </span>
        </span>
      </div>
      {entry.items.map((it) => {
        const f = foods[it.foodId];
        return (
          <div key={it.id} className="item-row">
            <span className="item-name">{f?.name ?? "Aliment inconnu"}</span>
            <input
              type="number"
              min={5}
              step={5}
              key={it.qty}
              defaultValue={it.qty}
              onBlur={(e) =>
                setItemQty(entry.id, it.id, Number(e.target.value))
              }
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              aria-label={`Quantité de ${f?.name ?? "l'aliment"}`}
            />
            <span className="muted small">{f?.unit ?? "g"}</span>
            <span className="muted small kcal">
              {f ? fmt(itemNutrients(f, it.qty).kcal) : "–"} kcal
            </span>
            <button
              className="icon-btn"
              onClick={() => removeItem(entry.id, it.id)}
              aria-label="Retirer cet aliment"
            >
              <Icon name="x" size={12} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

function FoodDetail({
  food,
  goals,
  onClose,
}: {
  food: Food;
  goals: Goals;
  onClose: () => void;
}) {
  const color = groupColor(food.group);
  const per100 = itemNutrients(food, 100);
  return (
    <Modal
      onClose={onClose}
      eyebrow="Fiche aliment"
      title={food.name}
      subtitle={`Valeurs pour 100 ${food.unit}`}
    >
      <div className="food-detail">
        <FoodIcon image={food.image} name={food.name} color={color} size={52} />
        <div>
          <strong>{food.name}</strong>
          <p className="muted small">
            {food.brand ?? "Sans marque"} ·{" "}
            {food.group ? (GROUP_LABELS[food.group] ?? food.group) : "?"}
            {food.subgroup ? ` · ${food.subgroup}` : ""}
            {food.nutriscore
              ? ` · Nutri-Score ${food.nutriscore.toUpperCase()}`
              : ""}
          </p>
        </div>
      </div>
      <p className="muted small">
        Part de l'objectif quotidien pour 100 {food.unit} :
      </p>
      <NutrientBars total={per100} goals={goals} />
      <button
        className="btn wide"
        onClick={() => (quickAddFood(food.id), onClose())}
      >
        <Icon name="plus" /> Ajouter au planning (100 {food.unit})
      </button>
    </Modal>
  );
}
