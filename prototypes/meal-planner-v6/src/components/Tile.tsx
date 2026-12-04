// Frame shared by every secondary view: title, optional actions, close button.

import type { ReactNode } from "react";
import type { TileName } from "../types";
import { useAppStore } from "../stores/store";
import { Icon, type IconName } from "./Icon";

type Props = {
  closeIcon?: IconName; // default: x
  tile: TileName;
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
};

export function Tile({
  tile,
  title,
  subtitle,
  actions,
  closeIcon = "x",
  children,
}: Props) {
  const dispatch = useAppStore((s) => s.dispatch);
  return (
    <section className="tile" aria-label={title}>
      <header className="tile-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="muted small">{subtitle}</p>}
        </div>
        <div className="tile-actions">
          {actions}
          <button
            className="icon-btn"
            onClick={() =>
              dispatch({ type: "ui/tileToggled", payload: { tile } })
            }
            title="Masquer cette vue"
            aria-label={`Masquer ${title}`}
          >
            <Icon name={closeIcon} size={14} />
          </button>
        </div>
      </header>
      <div className="tile-body">{children}</div>
    </section>
  );
}
