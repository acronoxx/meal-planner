import type { Profile } from "../../types";
import { shallowEqual } from "../../utils";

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
      const newState = { ...state, ...action.payload };
      if (shallowEqual(state, newState)) return state;
      return newState;
    }

    default: {
      return state;
    }
  }
}
