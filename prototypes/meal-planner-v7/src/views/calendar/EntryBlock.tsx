// One entry of the calendar: a single food is drawn as its icon only (chip), a
// meal or several foods as a pill with a name. Presentational and memoised:
// it only re-renders when its own props change.

import { memo } from "react";
import type { EntryLook } from "../../utils/entryLook";
import { fmt } from "../../utils/nutrition";
import type { Kind } from "./geometry";

export type Detail = "compact" | "normal" | "full"; // semantic zoom levels

type Props = {
  id: string;
  kind: Kind;
  left: number;
  top: number;
  width: number;
  height: number;
  look: EntryLook;
  kcal: number;
  time: string;
  lines: string[]; // "Banane · 120 g"
  detail: Detail;
  selected: boolean;
  preview: boolean; // would be selected by the rubber band in progress
  hovered: boolean;
  linked: boolean; // contains the food hovered in another view
  searchHit: boolean;
  dimmed: boolean;
  dropTarget: boolean;
  ghost?: boolean; // follows the pointer during a move
  onPointerDown?: (e: React.PointerEvent, id: string) => void;
  onResizeDown?: (e: React.PointerEvent, id: string) => void;
  onEnter?: (id: string) => void;
  onLeave?: () => void;
  onContextMenu?: (e: React.MouseEvent, id: string) => void;
};

export const EntryBlock = memo(function EntryBlock(p: Props) {
  const cls = [
    "entry",
    p.kind,
    p.selected && "selected",
    p.preview && "preview",
    p.hovered && "hovered",
    p.linked && "linked",
    p.searchHit && "search-hit",
    p.dimmed && "dimmed",
    p.dropTarget && "drop-target",
    p.ghost && "ghost",
  ]
    .filter(Boolean)
    .join(" ");

  const tooltip = `${p.time} · ${p.look.label}\n${p.lines.join("\n")}\n${fmt(p.kcal)} kcal`;
  const icon = Math.round(p.height * 0.68);

  return (
    <div
      className={cls}
      data-entry-id={p.ghost ? undefined : p.id}
      style={{
        left: p.left,
        top: p.top,
        width: p.width,
        height: p.height,
        ["--c" as string]: p.look.color,
      }}
      title={p.ghost ? undefined : tooltip}
      onPointerDown={p.onPointerDown && ((e) => p.onPointerDown!(e, p.id))}
      onPointerEnter={p.onEnter && (() => p.onEnter!(p.id))}
      onPointerLeave={p.onLeave}
      onContextMenu={p.onContextMenu && ((e) => p.onContextMenu!(e, p.id))}
      role="button"
      aria-pressed={p.selected}
      aria-label={tooltip}
    >
      {p.look.image ? (
        <img
          className="entry-icon"
          src={p.look.image}
          alt=""
          width={icon}
          height={icon}
          draggable={false}
        />
      ) : (
        <span className="entry-initial">{p.look.label.charAt(0)}</span>
      )}
      {p.kind === "pill" && (
        <span className="entry-text">
          <span className="entry-label">{p.look.label}</span>
          {p.detail === "full" && (
            <span className="entry-meta">
              {p.time} · {fmt(p.kcal)} kcal
            </span>
          )}
        </span>
      )}
      {p.kind === "pill" && p.detail !== "full" && (
        <span className="entry-kcal">{fmt(p.kcal)}</span>
      )}
      {p.kind === "chip" && p.detail === "full" && (
        <span className="entry-badge">{fmt(p.kcal)}</span>
      )}
      {!p.ghost && p.onResizeDown && (
        <span
          className="entry-handle"
          title="Glisser pour changer la portion"
          onPointerDown={(e) => p.onResizeDown!(e, p.id)}
        />
      )}
    </div>
  );
});
