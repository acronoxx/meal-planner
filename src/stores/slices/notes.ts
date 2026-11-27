import type { Note } from "../../types";

export type NotesState = Record<string, Note>

export const notesInitial: NotesState = {}

export type NotesAction =
    | { type: "notes/created", payload: Note }
    | { type: "notes/updated", payload: Note }
    | { type: "notes/deleted", payload: {id: string} }

export function notesReducer(state: NotesState, action: NotesAction): NotesState {
    switch (action.type) {
        case "notes/created": {
            if (Object.hasOwn(state, action.payload.id)) return state;
            return { ...state, [action.payload.id]: action.payload }
        }

        case "notes/updated": {
            if (!Object.hasOwn(state, action.payload.id)) return state;
            return { ...state, [action.payload.id]: action.payload }
        }

        case "notes/deleted": {
            if (!Object.hasOwn(state, action.payload.id)) return state;
            const { [action.payload.id]: _removed, ...rest } = state;
            return rest
        }

        default: {
            return state
        }
    }
}