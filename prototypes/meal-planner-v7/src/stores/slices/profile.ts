// v6: body profile (weight, height, age, sport, sex, objective) used to compute
// the daily goals. Domain data: saved, undoable, exported.

import type { Profile } from "../../types";

export type ProfileState = Profile;

export const profileInitial: ProfileState = {
  weight: 70,
  height: 175,
  age: 25,
  sportHours: 3,
  sex: "man",
  objective: "maintain",
};

export type ProfileAction = {
  type: "profile/updated";
  payload: Partial<Profile>;
};

export function profileReducer(
  state: ProfileState,
  action: ProfileAction,
): ProfileState {
  switch (action.type) {
    case "profile/updated": {
      const next = { ...state, ...action.payload };
      return (Object.keys(next) as (keyof Profile)[]).every(
        (k) => next[k] === state[k],
      )
        ? state
        : next;
    }
    default: {
      return state;
    }
  }
}
