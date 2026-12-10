// Palette: foods of the catalog (virtualised list, 200k+ items) and meal library.
// The search text is in the store (ui.searchText) because the calendar uses it
// too (search and highlight). Filters and scroll position are local state.

import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { FoodIcon } from "../../components/FoodIcon";
import { Icon } from "../../components/Icon";
import { Tile } from "../../components/Tile";
import {
  archiveMeal,
  openMealEditor,
  showDetails,
  quickAddFood,
} from "../../stores/actionCreators";
import { activeMeals, selectionContent } from "../../stores/selectors";
import {
  catalogOrder,
  getProgress,
  searchCatalog,
  subscribeProgress,
  type SearchResult,
} from "../../services/catalogSearch";
import { useAppStore } from "../../stores/store";
import type { Food, Meal } from "../../types";
import { GROUP_LABELS, groupColor } from "../../utils/colors";
import { fmt, itemsNutrients } from "../../utils/nutrition";
import { matches, normalize, tokens } from "../../utils/search";
import { usePaletteDrag } from "../dnd/paletteDragContext";

const ROW_H = 54;
const OVERSCAN = 6;

// Content of the calendar selection, recomputed only when the selection or the
// calendar changes (not on hover).
function useSelectionContent() {
  const calendar = useAppStore((s) => s.calendar);
  const ids = useAppStore((s) => s.selection.ids);
  return useMemo(() => selectionContent(calendar, ids), [calendar, ids]);
}

export function CatalogTile() {
  const dispatch = useAppStore((s) => s.dispatch);
  const foods = useAppStore((s) => s.catalog.foods);
  const status = useAppStore((s) => s.catalog.status);
  const meals = useAppStore((s) => s.meals);
  const searchText = useAppStore((s) => s.ui.searchText);
  const selectionSize = useAppStore((s) => s.selection.ids.length);
  const [tab, setTab] = useState<"foods" | "meals">("foods");
  const [group, setGroup] = useState<string | null>(null);
  const [result, setResult] = useState<SearchResult | null>(null);

  // The search runs in the catalog worker: the main thread never scans the
  // 200k foods. Answers that arrive after a newer query are ignored.
  useEffect(() => {
    if (status !== "ready") return;
    let current = true;
    searchCatalog(searchText, group).then((r) => current && setResult(r));
    return () => {
      current = false;
    };
  }, [searchText, group, status]);

  const loaded = useSyncExternalStore(subscribeProgress, getProgress);
  const mealList = useMemo(() => {
    const t = tokens(searchText);
    return activeMeals(meals).filter((m) => matches(normalize(m.name), t));
  }, [meals, searchText]);
  const counts = result?.counts ?? {};

  return (
    <Tile
      tile="catalog"
      closeIcon="panelClose"
      title="Aliments & repas"
      subtitle={
        status === "ready"
          ? `${fmt(catalogOrder().length)} aliments · Open Food Facts`
          : status === "error"
            ? "Erreur de chargement du catalogue"
            : `Chargement… ${fmt(loaded)} aliments`
      }
    >
      <label className="search">
        <Icon name="search" />
        <input
          id="catalog-search"
          value={searchText}
          onChange={(e) =>
            dispatch({
              type: "ui/searchChanged",
              payload: { text: e.target.value },
            })
          }
          placeholder="Rechercher (ex. yaourt nature)"
          aria-label="Rechercher un aliment ou un repas"
        />
        {searchText && (
          <button
            className="icon-btn"
            onClick={() =>
              dispatch({ type: "ui/searchChanged", payload: { text: "" } })
            }
            aria-label="Effacer"
          >
            <Icon name="x" size={14} />
          </button>
        )}
        <kbd>/</kbd>
      </label>

      <div className="tabs" role="tablist">
        <button
          role="tab"
          aria-selected={tab === "foods"}
          onClick={() => setTab("foods")}
        >
          Aliments <span className="muted">{fmt(result?.total ?? 0)}</span>
        </button>
        <button
          role="tab"
          aria-selected={tab === "meals"}
          onClick={() => setTab("meals")}
          data-drop="meals"
          title="Déposez des entrées ici pour créer un repas"
        >
          Repas <span className="muted">{mealList.length}</span>
        </button>
      </div>

      {tab === "foods" ? (
        <>
          <div className="chips">
            <button
              className={group === null ? "chip on" : "chip"}
              onClick={() => setGroup(null)}
            >
              Tous
            </button>
            {Object.keys(GROUP_LABELS).map((g) => (
              <button
                key={g}
                className={group === g ? "chip on" : "chip"}
                style={{ ["--c" as string]: groupColor(g) }}
                disabled={!counts[g] && group !== g}
                onClick={() => setGroup(group === g ? null : g)}
              >
                {GROUP_LABELS[g]}{" "}
                <span className="muted">{fmt(counts[g] ?? 0)}</span>
              </button>
            ))}
          </div>
          {status !== "ready" || !result ? (
            <div className="empty">
              <div className="spinner" />
              <p>Chargement du catalogue en arrière-plan…</p>
            </div>
          ) : result.total === 0 ? (
            <div className="empty">
              <p>Aucun aliment trouvé.</p>
              {group && (
                <button className="link" onClick={() => setGroup(null)}>
                  Chercher dans tous les groupes
                </button>
              )}
            </div>
          ) : (
            <VirtualFoods result={result} foods={foods} />
          )}
        </>
      ) : (
        <MealsList
          meals={mealList}
          foods={foods}
          selectionSize={selectionSize}
        />
      )}
    </Tile>
  );
}

// Only the visible rows are rendered (virtualisation): fluid with 200k foods.
function VirtualFoods({
  result,
  foods,
}: {
  result: SearchResult;
  foods: Record<string, Food>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = useState(0);
  const [height, setHeight] = useState(400);
  const order = catalogOrder();
  const selection = useSelectionContent();

  useLayoutEffect(() => {
    const el = ref.current!;
    const ro = new ResizeObserver(() => setHeight(el.clientHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // New search: back to the top. The state is reset during render (React's
  // pattern for "reset state when a prop changes"), the DOM in an effect.
  const [prevResult, setPrevResult] = useState(result);
  if (result !== prevResult) {
    setPrevResult(result);
    setScroll(0);
  }
  useLayoutEffect(() => {
    ref.current?.scrollTo({ top: 0 });
  }, [result]);

  const first = Math.max(0, Math.floor(scroll / ROW_H) - OVERSCAN);
  const last = Math.min(
    result.total,
    Math.ceil((scroll + height) / ROW_H) + OVERSCAN,
  );
  const rows: { food: Food; top: number }[] = [];
  for (let i = first; i < last; i++) {
    const food = foods[order[result.indices ? result.indices[i] : i]];
    if (food) rows.push({ food, top: i * ROW_H });
  }

  return (
    <div
      className="vlist"
      ref={ref}
      onScroll={(e) => setScroll(e.currentTarget.scrollTop)}
    >
      <div style={{ height: result.total * ROW_H, position: "relative" }}>
        {rows.map(({ food, top }) => (
          <FoodRow
            key={food.id}
            food={food}
            top={top}
            linked={selection.foods.has(food.id)}
          />
        ))}
      </div>
    </div>
  );
}

const NUTRI_COLORS: Record<string, string> = {
  a: "#1e8f4e",
  b: "#7ac143",
  c: "#f2c12e",
  d: "#ee8a1c",
  e: "#e04a1f",
};

const FoodRow = memo(function FoodRow({
  food,
  top,
  linked,
}: {
  food: Food;
  top: number;
  linked: boolean; // in the entries selected in the calendar
}) {
  const dispatch = useAppStore((s) => s.dispatch);
  const inspected = useAppStore((s) => s.ui.inspectedFoodId === food.id);
  const { start } = usePaletteDrag();
  const color = groupColor(food.group);
  return (
    <div
      className={`food-row${inspected ? " inspected" : ""}${linked ? " linked" : ""}`}
      style={{ top, height: ROW_H }}
      onPointerDown={(e) =>
        start(
          e,
          { kind: "food", id: food.id },
          { label: food.name, image: food.image, color },
          () => showDetails(food.id), // a click (no drag): food details pop-up
        )
      }
      onPointerEnter={() =>
        dispatch({
          type: "selection/hovered",
          payload: { hovered: { kind: "food", id: food.id } },
        })
      }
      onPointerLeave={() =>
        dispatch({ type: "selection/hovered", payload: { hovered: null } })
      }
      title="Glisser vers le calendrier · cliquer pour voir le détail"
    >
      <FoodIcon image={food.image} name={food.name} color={color} size={34} />
      <span className="food-text">
        <span className="food-name">{food.name}</span>
        <span className="food-sub">
          {food.brand ? `${food.brand} · ` : ""}
          {fmt(food.kcal_100)} kcal / 100 {food.unit}
        </span>
      </span>
      {food.nutriscore && (
        <span
          className="nutri"
          style={{ background: NUTRI_COLORS[food.nutriscore] }}
          title={`Nutri-Score ${food.nutriscore.toUpperCase()}`}
        >
          {food.nutriscore.toUpperCase()}
        </span>
      )}
      <button
        className="icon-btn add"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => quickAddFood(food.id)}
        aria-label={`Ajouter ${food.name} au planning`}
        title="Ajouter à midi (aujourd'hui ou lundi)"
      >
        <Icon name="plus" />
      </button>
    </div>
  );
});

// Meal library: named groups of foods. Drop zone for calendar entries.
function MealsList({
  meals,
  foods,
  selectionSize,
}: {
  meals: Meal[];
  foods: Record<string, Food>;
  selectionSize: number;
}) {
  const selection = useSelectionContent();
  return (
    <div className="meals" data-drop="meals">
      <button
        className="btn wide"
        onClick={() =>
          openMealEditor(null, useAppStore.getState().selection.ids)
        }
        title="Ctrl G"
      >
        <Icon name="pot" />{" "}
        {selectionSize > 0
          ? `Nouveau repas avec la sélection (${selectionSize})`
          : "Nouveau repas"}
      </button>
      {meals.length === 0 && (
        <div className="empty">
          <p>Aucun repas enregistré.</p>
          <p className="muted small">
            Glissez des entrées du calendrier ici, ou sélectionnez-les puis Ctrl
            G.
          </p>
        </div>
      )}
      {meals.map((m) => (
        <MealCard
          key={m.id}
          meal={m}
          linked={selection.meals.has(m.id)}
          kcal={itemsNutrients(m.items, foods).kcal}
        />
      ))}
      <div className="drop-hint">Déposer ici pour créer un repas</div>
    </div>
  );
}

function MealCard({
  meal,
  kcal,
  linked,
}: {
  meal: Meal;
  kcal: number;
  linked: boolean; // used by an entry selected in the calendar
}) {
  const dispatch = useAppStore((s) => s.dispatch);
  const { start } = usePaletteDrag();
  return (
    <div
      className={`meal-card${linked ? " linked" : ""}`}
      style={{ ["--c" as string]: meal.color }}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) return;
        // Drag: to the calendar. Click: edit the meal (name, colour, icon, foods).
        start(
          e,
          { kind: "meal", id: meal.id },
          { label: meal.name, image: meal.image, color: meal.color },
          () => openMealEditor(meal.id),
        );
      }}
      onPointerEnter={() =>
        dispatch({
          type: "selection/hovered",
          payload: { hovered: { kind: "meal", id: meal.id } },
        })
      }
      onPointerLeave={() =>
        dispatch({ type: "selection/hovered", payload: { hovered: null } })
      }
      title="Glisser vers le calendrier · cliquer pour modifier"
    >
      <FoodIcon
        image={meal.image}
        name={meal.name}
        color={meal.color}
        size={34}
      />
      <span className="food-text">
        <span className="food-name">{meal.name}</span>
        <span className="food-sub">
          {meal.items.length} aliment{meal.items.length > 1 ? "s" : ""} ·{" "}
          {fmt(kcal)} kcal
        </span>
      </span>
      <button
        className="icon-btn danger"
        onClick={() => archiveMeal(meal.id)}
        aria-label={`Supprimer ${meal.name}`}
        title="Retirer de la bibliothèque (les entrées restent)"
      >
        <Icon name="trash" size={14} />
      </button>
    </div>
  );
}
