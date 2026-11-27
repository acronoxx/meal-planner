import type { Goals } from "../../types"

export type GoalsState = Goals;

export const goalsInitial: GoalsState = {
    kcal: 2500,
    protein: 75,
    fat: 90,
    carbs: 310,
    sugars: 60,
    sodium: 2,
    fiber: 30,
    saturatedFat: 25,
}

export type GoalsAction = { type: "goals/updated"; payload: Partial<Goals> }

export function goalsReducer(state: GoalsState, action: GoalsAction): GoalsState {
    switch (action.type) {
        case "goals/updated": {
            const newState = { ...state };
            for (const key of Object.keys(action.payload) as (keyof Goals)[]) {
                const v = action.payload[key];
                if (v === undefined) continue;
                if (v === null || v >= 0) newState[key] = v;
            }
            return newState
        }
        
        default: {
            return state
        }
    }
}