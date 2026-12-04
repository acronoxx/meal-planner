// Horizontal bars: value of each nutrient against its target (red when over).

import type { Goals, Nutrients } from "../types";
import { fmt, MINIMUMS, NUTRIENTS } from "../utils/nutrition";

type Props = { total: Nutrients; goals?: Goals; preview?: Nutrients | null };

export function NutrientBars({ total, goals, preview }: Props) {
  return (
    <div className="nbars">
      {NUTRIENTS.map(({ key, label, unit }) => {
        const goal = goals?.[key] ?? null;
        const value = preview ? preview[key] : total[key];
        const ref = goal ?? Math.max(value, 1);
        const over = goal !== null && !MINIMUMS.includes(key) && value > goal;
        const digits = key === "sodium" ? 2 : value < 10 ? 1 : 0;
        return (
          <div
            key={key}
            className={`nbar${over ? " over" : ""}${key === "sugars" || key === "saturatedFat" ? " sub" : ""}`}
          >
            <span className="nbar-label">{label}</span>
            <span className="nbar-track">
              <span
                className="nbar-fill"
                style={{ width: `${Math.min(100, (value / ref) * 100)}%` }}
              />
              {over && (
                <span
                  className="nbar-over"
                  style={{
                    width: `${Math.min(100, ((value - goal) / goal) * 100)}%`,
                  }}
                />
              )}
            </span>
            <span className="nbar-value">
              {fmt(value, digits)}
              {goal !== null && (
                <span className="muted">
                  {" "}
                  / {fmt(goal, key === "sodium" ? 1 : 0)}
                </span>
              )}{" "}
              {unit}
            </span>
          </div>
        );
      })}
    </div>
  );
}
