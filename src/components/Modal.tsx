import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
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

  const titleId = useId();
  useLayoutEffect(() => {
    const modal = ref.current!;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" && e.key !== "Tab") return;
      // Stacked pop-ups: only the one on top (last in the page) closes.
      const open = document.querySelectorAll(".modal-backdrop");
      if (!open[open.length - 1]?.contains(ref.current)) return;
      if (e.key === "Tab") {
        const controls = Array.from(
          modal.querySelectorAll<HTMLElement>(
            "button, input, textarea, select, a[href], [tabindex]",
          ),
        ).filter(
          (el) =>
            el.tabIndex >= 0 &&
            !el.matches(":disabled") &&
            el.getClientRects().length,
        );
        const index = controls.findIndex((el) => el === document.activeElement);
        if (
          index < 0 ||
          (e.shiftKey ? index === 0 : index === controls.length - 1)
        ) {
          e.preventDefault();
          (controls[e.shiftKey ? controls.length - 1 : 0] ?? modal).focus();
        }
        return;
      }
      e.stopImmediatePropagation(); // does not clear the calendar selection
      onCloseRef.current();
    };

    window.addEventListener("keydown", onKey, true);

    const previous = document.activeElement as HTMLElement | null;
    (
      modal.querySelector<HTMLElement>("[data-initial-focus]") ??
      modal.querySelector<HTMLElement>(".modal-head [aria-label='Fermer']") ??
      modal
    ).focus();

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
        aria-labelledby={titleId}
        tabIndex={-1}
        ref={ref}
      >
        <header className="modal-head">
          <div>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h2 id={titleId}>{title}</h2>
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
