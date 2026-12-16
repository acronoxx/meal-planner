// Commit on blur for a single undo step. Clearing a note deletes it.

import { useMemo, useState } from "react";
import { Icon } from "../../components/Icon";
import { Modal } from "../../components/Modal";
import { addNote, deleteNote, updateNote } from "../../stores/actionCreators";
import { notesByDay } from "../../stores/selectors";
import { useAppStore } from "../../stores/store";
import type { DayString } from "../../types";
import { formatLong } from "../../utils/dates";

export function NotesModal({ day }: { day: DayString }) {
  const dispatch = useAppStore((s) => s.dispatch);
  const notes = useAppStore((s) => s.notes);
  const list = useMemo(() => notesByDay(notes).get(day) ?? [], [notes, day]);
  const [draft, setDraft] = useState("");
  const close = () => dispatch({ type: "ui/notesClosed" });
  const submit = () => {
    addNote(day, draft);
    setDraft("");
  };

  return (
    <Modal
      onClose={close}
      eyebrow="Notes du jour"
      title={<span className="capitalize">{formatLong(day)}</span>}
      width={520}
    >
      <div className="notes">
        {list.map((n) => (
          <div key={n.id} className="note">
            <textarea
              key={n.content}
              defaultValue={n.content}
              maxLength={2000}
              rows={Math.min(6, Math.max(2, n.content.split("\n").length))}
              onBlur={(e) => updateNote(n.id, e.target.value)}
              aria-label="Note"
            />
            <button
              className="icon-btn danger"
              onClick={() => deleteNote(n.id)}
              aria-label="Supprimer la note"
              title="Supprimer"
            >
              <Icon name="trash" size={14} />
            </button>
          </div>
        ))}
        <div className="note new">
          <textarea
            data-initial-focus
            value={draft}
            maxLength={2000}
            rows={3}
            placeholder="Nouvelle note (ex. repas au restaurant, séance de sport, ressenti…)"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit();
            }}
          />
        </div>
        <div className="modal-actions">
          <span className="muted tiny">Ctrl Entrée pour ajouter</span>
          <button className="btn" disabled={!draft.trim()} onClick={submit}>
            <Icon name="plus" /> Ajouter la note
          </button>
        </div>
      </div>
    </Modal>
  );
}
