// Pop-up window (same style as v5). Escape or a click outside closes it.

import { useEffect, useRef, type ReactNode } from "react";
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

  onCloseRef.current = onClose;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation(); // does not clear the calendar selection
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

// True when a pop-up is open: the shortcuts of the calendar are then disabled.
export const isModalOpen = () =>
  document.querySelector(".modal-backdrop") !== null;
