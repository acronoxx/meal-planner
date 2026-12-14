import { Tile } from "../../components/Tile";

const GESTURES: [string, string][] = [
  ["Glisser un aliment / un repas", "vers un jour et une heure du calendrier"],
  ["Glisser un aliment sur une entrée", "l'ajoute à cette entrée"],
  ["Clic sur une entrée", "la sélectionne"],
  ["Double-clic sur une entrée", "ouvre son détail"],
  ["Maj + clic, Ctrl + clic", "ajouter à la sélection, basculer"],
  [
    "Maintenir et glisser une entrée",
    "la déplace (toute la sélection si elle en fait partie)",
  ],
  ["Alt + glisser", "duplique au lieu de déplacer"],
  ["Glisser des entrées vers « Repas »", "crée un repas avec ces aliments"],
  ["Rond en bas d'une entrée", "glisser pour changer la portion (pas de 5 g)"],
  [
    "Glisser dans le vide",
    "sélection rectangulaire (Maj ajoute, Ctrl inverse, Alt retire)",
  ],
  ["Ctrl + molette, + / −", "zoom (plus ou moins de détails)"],
  ["Clic du milieu, Espace + glisser", "se déplacer"],
  [
    "Clic sur un jour ou un total",
    "bilan du jour (en bas à gauche : la semaine)",
  ],
  ["Clic sur un aliment du catalogue", "sa fiche"],
  ["Clic sur un repas", "le modifier (nom, icône, couleur, aliments)"],
  [
    "Glisser une portion (panneau Sélection)",
    "change la quantité, l'entrée suit en direct (Échap annule)",
  ],
  ["Clic droit", "menu contextuel"],
  [
    "Clic droit sur un jour ou « Semaine »",
    "répéter chaque semaine jusqu’à une date",
  ],
  ["Clic droit sur un repas archivé", "désarchiver le repas"],
  [
    "Clic droit → « Ajouter une note »",
    "note sur un jour (pastille jaune dans l'en-tête)",
  ],
];

const SHORTCUTS: [string, string][] = [
  ["Ctrl Z / Ctrl Maj Z", "annuler / rétablir"],
  ["Suppr", "supprimer la sélection"],
  ["Entrée", "détail de la sélection"],
  ["Ctrl C / X / V", "copier / couper / coller"],
  ["Ctrl D", "dupliquer au jour suivant"],
  ["Ctrl G", "repas avec la sélection"],
  ["Ctrl A", "sélectionner la semaine"],
  ["N", "note sur le jour (sélection ou dernier jour pointé)"],
  ["S", "panneau Sélection (portions et total)"],
  ["Flèches (Maj : 1 h)", "déplacer la sélection"],
  ["Échap", "annuler le geste / fermer"],
  ["0 · / · ?", "recentrer · rechercher · aide"],
];

export function HelpPanel() {
  return (
    <Tile tile="help" title="Aide" subtitle="Gestes, raccourcis et crédits">
      <h3>Gestes</h3>
      <dl className="help">
        {GESTURES.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <h3>Raccourcis</h3>
      <dl className="help">
        {SHORTCUTS.map(([k, v]) => (
          <div key={k}>
            <dt>
              <kbd>{k}</kbd>
            </dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <h3>Crédits et licences</h3>
      <p>
        <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener noreferrer">
          © Open Food Facts contributors
        </a>
        . Le fichier <code>data.csv</code> est une adaptation de cette base
        de données, distribuée sous la même licence{" "}
        <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">
          ODbL 1.0
        </a>.
      </p>
      <p>
        Icônes{" "}
        <a href="https://openmoji.org" target="_blank" rel="noopener noreferrer">
          OpenMoji
        </a>{" "}
        sous licence{" "}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">
          CC BY-SA 4.0
        </a>.
      </p>
    </Tile>
  );
}
