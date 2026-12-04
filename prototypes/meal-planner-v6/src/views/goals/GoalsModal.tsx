// Pop-up: body profile (from v5) and daily goals. "Calculer" fills the goals
// with the Mifflin-St Jeor estimate; every goal can then be adjusted by hand.
// Fields are committed on blur / change (one undo step per change).

import { Icon } from "../../components/Icon";
import { Modal } from "../../components/Modal";
import { closeTile } from "../../stores/actionCreators";
import { useAppStore } from "../../stores/store";
import type { Objective, Profile, Sex } from "../../types";
import {
  activityFactor,
  bmi,
  bmiCategory,
  bmr,
  computeGoals,
} from "../../utils/goalsCalc";
import { fmt, NUTRIENTS } from "../../utils/nutrition";

const BODY: {
  key: "weight" | "height" | "age" | "sportHours";
  label: string;
  unit: string;
  min: number;
  max: number;
}[] = [
  { key: "weight", label: "Poids", unit: "kg", min: 20, max: 400 },
  { key: "height", label: "Taille", unit: "cm", min: 80, max: 260 },
  { key: "age", label: "Âge", unit: "ans", min: 5, max: 120 },
  { key: "sportHours", label: "Sport", unit: "h / sem.", min: 0, max: 60 },
];

export function GoalsModal() {
  const dispatch = useAppStore((s) => s.dispatch);
  const goals = useAppStore((s) => s.goals);
  const profile = useAppStore((s) => s.profile);
  const close = () => closeTile("goals");

  const setProfile = (patch: Partial<Profile>) =>
    dispatch({ type: "profile/updated", payload: patch });
  const estimate = computeGoals(profile);
  const imc = bmi(profile);

  return (
    <Modal
      onClose={close}
      eyebrow="Profil nutritionnel"
      title="Objectifs"
      width={900}
    >
      <div className="goals-layout">
        <section>
          <h3>Mon profil</h3>
          <div className="body-grid">
            {BODY.map(({ key, label, unit, min, max }) => (
              <label key={key} className="field-card">
                <span>{label}</span>
                <span className="goal-input">
                  <input
                    type="number"
                    min={min}
                    max={max}
                    key={profile[key]}
                    defaultValue={profile[key]}
                    onBlur={(e) => {
                      const v = Number(e.target.value);
                      if (Number.isFinite(v) && v >= min && v <= max)
                        setProfile({ [key]: v });
                      else e.target.value = String(profile[key]); // invalid: back to the stored value
                    }}
                    onKeyDown={(e) =>
                      e.key === "Enter" && e.currentTarget.blur()
                    }
                  />
                  <small>{unit}</small>
                </span>
              </label>
            ))}
          </div>
          <div className="choice-row">
            <span className="muted small">Sexe</span>
            <div className="segmented small">
              {(
                [
                  ["man", "Homme"],
                  ["woman", "Femme"],
                  ["other", "Autre"],
                ] as [Sex, string][]
              ).map(([v, l]) => (
                <button
                  key={v}
                  aria-selected={profile.sex === v}
                  onClick={() => setProfile({ sex: v })}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="choice-row">
            <span className="muted small">Objectif</span>
            <div className="segmented small">
              {(
                [
                  ["lose", "Perdre"],
                  ["maintain", "Maintenir"],
                  ["gain", "Prendre"],
                ] as [Objective, string][]
              ).map(([v, l]) => (
                <button
                  key={v}
                  aria-selected={profile.objective === v}
                  onClick={() => setProfile({ objective: v })}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="estimate">
            <div>
              <strong>
                <Icon name="sparkles" /> IMC : {fmt(imc, 1)}{" "}
                <span className="muted">({bmiCategory(imc)})</span>
              </strong>
              <p className="small">
                Métabolisme de base {fmt(bmr(profile))} kcal × activité{" "}
                {fmt(activityFactor(profile.sportHours), 3)} →{" "}
                <b>{fmt(estimate.kcal)} kcal / jour</b>
              </p>
            </div>
            <button
              className="btn"
              onClick={() =>
                dispatch({ type: "goals/updated", payload: estimate })
              }
            >
              Calculer mes objectifs
            </button>
          </div>
          <p className="muted tiny">
            Formule de Mifflin-St Jeor. Repère indicatif : pour un objectif
            médical, demande conseil à un professionnel de santé.
          </p>
        </section>

        <section>
          <h3>Repères quotidiens</h3>
          <div className="goals">
            {NUTRIENTS.map(({ key, label, unit }) => (
              <label key={key} className="field-card">
                <span>{label}</span>
                <span className="goal-input">
                  <input
                    type="number"
                    min={0}
                    step={key === "sodium" ? 0.1 : key === "kcal" ? 50 : 1}
                    key={String(goals[key])}
                    defaultValue={goals[key] ?? ""}
                    placeholder="aucun"
                    onBlur={(e) => {
                      const raw = e.target.value.trim();
                      const v = raw === "" ? null : Number(raw);
                      if (v === null || (Number.isFinite(v) && v >= 0))
                        dispatch({
                          type: "goals/updated",
                          payload: { [key]: v },
                        });
                    }}
                    onKeyDown={(e) =>
                      e.key === "Enter" && e.currentTarget.blur()
                    }
                  />
                  <small>{unit}</small>
                </span>
              </label>
            ))}
          </div>
          <p className="muted tiny">
            Champ vide = pas de limite pour ce nutriment.
          </p>
          <button className="btn wide" onClick={close}>
            Enregistrer
          </button>
        </section>
      </div>
    </Modal>
  );
}
