// Colours of the visual encoding (PNNS group of a food, palette of meals).

export const GROUP_COLORS: Record<string, string> = {
  "Fruits and vegetables": "#3f9a5b",
  "Cereals and potatoes": "#c98a2b",
  "Fish Meat Eggs": "#b5523b",
  "Milk and dairy products": "#4f7fc4",
  "Fat and sauces": "#c9a227",
  "Sugary snacks": "#c2577f",
  "Salty snacks": "#9a6a3c",
  "Composite foods": "#7b61b8",
  Beverages: "#2f95a8",
  "Alcoholic beverages": "#8a3f5f",
};

export const GROUP_LABELS: Record<string, string> = {
  "Fruits and vegetables": "Fruits & légumes",
  "Cereals and potatoes": "Féculents",
  "Fish Meat Eggs": "Viande, poisson, œufs",
  "Milk and dairy products": "Produits laitiers",
  "Fat and sauces": "Matières grasses",
  "Sugary snacks": "Produits sucrés",
  "Salty snacks": "Apéritif",
  "Composite foods": "Plats composés",
  Beverages: "Boissons",
  "Alcoholic beverages": "Alcools",
};

export const MEAL_PALETTE = [
  "#2f6b4f",
  "#b5523b",
  "#4f7fc4",
  "#c98a2b",
  "#7b61b8",
  "#c2577f",
  "#2f95a8",
];

export const groupColor = (group: string | null) =>
  (group && GROUP_COLORS[group]) || "#7a857c";
