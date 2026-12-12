// Pop-up window (same style as v5). Escape or a click outside closes it.

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";

type Props = {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  width?: number;
  onClose: () => void;
  children: ReactNode;
};

export function Modal({
  eyebrow,
  title,
  subtitle,
  actions,
  width = 560,
  onClose,
  children,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  // Latest onClose, read by the Escape listener (refs are written after render).
  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Stacked pop-ups: only the one on top (last in the page) closes.
      const open = document.querySelectorAll(".modal-backdrop");
      if (!open[open.length - 1]?.contains(ref.current)) return;
      e.stopImmediatePropagation(); // does not clear the calendar selection
      onCloseRef.current();
    };

    window.addEventListener("keydown", onKey, true);

    const previous = document.activeElement as HTMLElement | null;
    if (!ref.current?.contains(document.activeElement)) {
      ref.current?.focus();
    }

    return () => {
      window.removeEventListener("keydown", onKey, true);
      previous?.focus?.();
    };
  }, []);

  return (
    <div
      className="modal-backdrop"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal"
        style={{ maxWidth: width }}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        ref={ref}
      >
        <header className="modal-head">
          <div>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h2>{title}</h2>
            {subtitle && <p className="muted small">{subtitle}</p>}
          </div>
          <div className="tile-actions">
            {actions}
            <button
              className="icon-btn round"
              onClick={onClose}
              aria-label="Fermer"
            >
              <Icon name="x" />
            </button>
          </div>
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
