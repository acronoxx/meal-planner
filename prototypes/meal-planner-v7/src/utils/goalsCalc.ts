// Daily goals computed from the body profile (from v5, with the Mifflin-St Jeor
// equation). Indicative values, not a medical prescription.
//
//   BMR (kcal/day) = 10 x weight(kg) + 6.25 x height(cm) - 5 x age + s
//   s = +5 (man), -161 (woman), -78 (other: mean of both)
//   energy = BMR x activity factor (from the hours of sport per week)
//            - 500 kcal to lose weight (~0.5 kg / week), + 300 to gain
// Macros: protein in g/kg, fat 35 % of energy, carbs = the rest;
// limits: saturated fat and sugars 10 % of energy, fiber 30 g, sodium 2 g (WHO).

import type { Goals, Profile } from "../types";

const SEX_CONSTANT = { man: 5, woman: -161, other: -78 } as const;
const OBJECTIVE_DELTA = { lose: -500, maintain: 0, gain: 300 } as const;

export function bmr(p: Profile): number {
  return 10 * p.weight + 6.25 * p.height - 5 * p.age + SEX_CONSTANT[p.sex];
}

// Classic activity factors (sedentary 1.2 ... very active 1.9).
export function activityFactor(sportHours: number): number {
  if (sportHours < 1) return 1.2;
  if (sportHours < 3) return 1.375;
  if (sportHours < 6) return 1.55;
  if (sportHours < 10) return 1.725;
  return 1.9;
}

export function bmi(p: Profile): number {
  return p.weight / (p.height / 100) ** 2;
}

export function bmiCategory(value: number): string {
  if (value < 18.5) return "insuffisance pondérale";
  if (value < 25) return "corpulence normale";
  if (value < 30) return "surpoids";
  return "obésité";
}

export function computeGoals(p: Profile): Record<keyof Goals, number> {
  const maintenance = bmr(p) * activityFactor(p.sportHours);
  const kcal = Math.max(
    1200,
    Math.round((maintenance + OBJECTIVE_DELTA[p.objective]) / 10) * 10,
  );
  const protein = Math.round(
    p.weight * (p.objective === "maintain" ? 1.2 : 1.6),
  );
  const fat = Math.round((kcal * 0.35) / 9);
  const carbs = Math.max(50, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return {
    kcal,
    protein,
    fat,
    carbs,
    sugars: Math.round((kcal * 0.1) / 4),
    saturatedFat: Math.round((kcal * 0.1) / 9),
    fiber: 30,
    sodium: 2,
  };
}
