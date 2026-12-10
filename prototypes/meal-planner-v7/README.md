# Meal Planner — prototype v6

v6 reprend les vues et les fonctionnalités de v5 (Figma Make), mais les reconstruit sur **la vraie architecture du projet** : Vite + React + TypeScript, un store Zustand unique découpé en slices, le pattern Flux (`redux` middleware, actions sous forme d'événements, reducers purs), zundo et persist.
Tout le code Next.js, Payload, Tailwind et USDA de v5 a disparu.

## Lancer

```bash
cd prototypes/meal-planner-v6
npm run dev        # http://localhost:5180
npm run typecheck  # tsc --strict
```

Il n'y a rien à installer. Le prototype utilise les `node_modules` et le `public/` de la racine du projet (`data/data.csv`, `openmoji/*.svg`) : voir `vite.config.ts`. La racine n'est jamais modifiée.
Les données sont sauvegardées sous la clé `meal-planner-v6`, séparée de la vraie app.

## Structure (celle conseillée pour la vraie app)

```
src/
├─ App.tsx                 chargement du catalogue, raccourcis globaux (undo/redo, ?, /)
├─ types/ utils/ services/ copiés de la racine (+ ajouts signalés « v6 »)
├─ stores/
│  ├─ store.ts, actions.ts, slices/*   ← tes fichiers
│  ├─ selectors.ts         données dérivées (entrées par jour, totaux, sélection)
│  └─ actionCreators.ts    construit les payloads (ids, dates) puis dispatch :
│                          c'est ICI que chaque geste est commité dans le store
├─ components/             Tile, FoodIcon, NutrientBars, ContextMenu, Icon
└─ views/
   ├─ Layout.tsx, Toolbar.tsx, StatusBar.tsx
   ├─ dnd/PaletteDrag.tsx  glisser du catalogue vers le calendrier (état transitoire local)
   ├─ calendar/            vue principale + gestes (CalendarView, EntryBlock, geometry)
   ├─ catalog/             palette repliable : 218 k aliments virtualisés + bibliothèque de repas
   ├─ totals/              tuiles Jour, Semaine, Mois, Année (vues secondaires)
   └─ details/ goals/ history/ help/ summary/   pop-ups (comme v5) : détail, objectifs,
                                                historique, aide, bilan
```

L'**état transitoire** (geste en cours : déplacement, redimensionnement, rubber-band, glisser depuis la palette, ligne d'objectif) vit en `useState`, jamais dans le store. Le store ne reçoit qu'**une** action au relâchement. Échap annule sans rien dispatcher.

## Interface

- **Toolbar.** À gauche : annuler/rétablir et zoom. Au centre : Aujourd'hui, « ‹ semaine › » (les doubles flèches changent de mois). À droite : **Bilan**, **Objectifs**, **Historique** (icône horloge), **Aide**, export/import.
- **Calendrier à échelle adaptative.** Les heures sans entrée sont compressées (hachurées) et les heures avec des entrées s'agrandissent pour toutes les montrer ; s'il reste de la place, les heures vides se la partagent. Un aliment seul est affiché par **son icône uniquement**. Un repas (ou plusieurs aliments) est une pastille avec son nom.
- **Clic sur une entrée** : elle est sélectionnée et son détail s'ouvre. **Maintenir et glisser** : elle se déplace, sans pop-up. Maj/Ctrl + clic : sélection multiple, sans pop-up.
- **Clic sur un jour** (en-tête ou total en bas) : bilan du jour. **Clic sur « Semaine »** en bas à gauche : bilan de la semaine.
- **Historique** et **Aide** : panneau à droite, un seul à la fois (le bouton actif est en vert).
- **Notes** : clic droit → « Ajouter une note pour ce jour », ou la touche **N**. Une pastille jaune dans l'en-tête du jour montre le nombre de notes (survol = aperçu, clic = pop-up pour les modifier ou les supprimer). Les notes apparaissent aussi dans le bilan du jour.
- **Bilan** : pop-up Jour / Semaine / Mois / Année (reprise du `SummaryModal` de v5), en deux colonnes, sans barre de défilement.
- **Objectifs** : profil (poids, taille, âge, sport, sexe, objectif), IMC, et « Calculer mes objectifs » avec la formule de **Mifflin-St Jeor** (`utils/goalsCalc.ts`). Chaque objectif reste modifiable à la main.
- **Repas** : pop-up de création ou de modification, avec les aliments sélectionnés dans le calendrier **et/ou** choisis dans le catalogue, un nom, une couleur et une icône parmi les 72 de l'application. Option : remplacer les entrées sélectionnées par une entrée de ce repas. Toute l'opération forme **une seule étape d'annulation** (`dispatchAll` : zundo est mis en pause après la première action).
- **Pas de vue secondaire à droite pour l'instant** : le calendrier prend toute la largeur. `views/nutrients/NutrientMapTile.tsx` (carte 7 jours × 8 nutriments, reliée au calendrier, objectif à glisser) est gardé mais n'est plus affiché.
- **Calendrier net et stable** : tailles entières (pas de pixels fractionnaires, donc pas de flou), `scrollbar-gutter: stable`, hauteur calculée avec les bordures (pas de barre de défilement qui apparaît et disparaît en boucle).

## Performance du catalogue (218 k aliments)

Mesures avant et après, en build de production (*long tasks* = blocages du thread principal de plus de 50 ms) :

| | avant | après |
|---|---|---|
| chargement | 8,7 s bloqués, pic de 1,7 s | 0,35 s, pic de 0,19 s |
| survol d'une ligne | ~70 ms | 0 |
| frappe dans la recherche | ~100 ms par caractère | 0 |

Ce qui a été fait :
1. **`services/catalogWorker.ts`** : un worker qui télécharge et parse le CSV, construit l'index de recherche (noms normalisés, tri) et **fait les recherches**. Le thread principal ne reçoit que des indices (`Int32Array` transféré sans copie). `catalogSearch.ts` est le côté thread principal.
2. **Une seule mise à jour du store pour tout le catalogue**, au lieu d'un `chunkLoaded` par morceau. Le reducer recopie `foods` à chaque fois, donc N morceaux coûtent N copies de plus en plus grosses. La progression du chargement est un état transitoire hors store (`useSyncExternalStore`).
3. **Sélecteurs instantanés** : un sélecteur Zustand est relancé à chaque action, même un simple survol. Donc aucun calcul O(n) dedans : le calcul se fait dans un `useMemo`.
4. **Liste virtualisée** : seules les lignes visibles sont rendues.

## Changements apportés à tes fichiers (à reporter dans la vraie app si on les garde)

| Fichier | Changement |
|---|---|
| `types/index.ts` | Ajout de `NutrientKey`, `Nutrients`, `DayString`, `Workspace`. Indentation de `Hovered` corrigée. |
| `slices/ui.ts` | + `weekStart` (semaine affichée) et `inspectedFoodId`. + actions `ui/weekChanged`, `ui/foodInspected`. Zoom borné (`MIN_ZOOM`, `MAX_ZOOM`). Tuiles visibles au départ : catalogue, détails, jour, semaine. |
| `slices/profile.ts` | Nouveau : profil corporel (`profile/updated`). Fait partie des données du domaine (sauvegardé, annulable, exporté). |
| `types` `TileName` | `dayTotals`, `weekTotals`, `monthTotals`, `yearTotals` remplacés par `nutrientMap`. |
| `slices/ui.ts` (suite) | + `summary` (pop-up Bilan) et `mealEditor` (pop-up Repas), avec leurs actions `ui/summaryOpened/Closed` et `ui/mealEditorOpened/Closed`. |
| `slices/workspace.ts` | Nouveau : action `workspace/loaded` (import JSON), traitée directement dans le rootReducer. |
| `actions.ts` | + `WorkspaceAction`. |
| `store.ts` | `workspace/loaded` dans le rootReducer. `domain` exporté. `persist` : clé `meal-planner-v6`, et **`merge` qui valide le contenu de localStorage** (`utils/validate.ts`). |
| `slices/catalog.ts` | `chunkLoaded` : une copie du dictionnaire, puis des insertions (au lieu de `fromEntries` suivi d'un second spread). Même résultat, toujours immuable, environ 2 fois plus rapide. |
| `catalogLoader.ts` | `rowToFood` exporté (réutilisé par le worker). Le reste n'est plus appelé dans v6. |
| Autres slices, `utils/index.ts` | **Inchangés.** |

Le reste est nouveau : `selectors.ts`, `actionCreators.ts`, `utils/{dates,nutrition,search,colors,entryLook,validate}.ts`, `components/`, `views/`.

## Encodage visuel d'une entrée

- **Colonne** : le jour. **Ligne** : l'heure (l'heure exacte est dans le détail).
- **Taille** : l'énergie (la surface est proportionnelle aux kcal). Tirer le rond en bas à droite change donc la portion.
- **Couleur** : celle du repas, sinon celle du groupe PNNS. **Icône** : OpenMoji.

Zoom sémantique :
- **< 80 %** : tout en icônes ;
- **de 80 à 150 %** : pastilles des repas avec leur nom ;
- **≥ 150 %** : heure et kcal affichées.

## Fonctionnalités du sujet

Légende : ✅ fait · ➖ non fait. Le niveau est indiqué entre crochets. ★ marque une fonctionnalité de niveau 2 ou 3 codée avec nos propres pointer events.

**Vue principale**
- ✅ [1] Encodage d'au moins 2 attributs : position (jour, heure), hauteur (kcal), couleur, icône.
- ✅ [1] Manipulation directe : déplacer ★, redimensionner la portion ★, déposer un aliment sur une entrée pour l'y ajouter.

**Sélection**
- ✅ [1] Clic, Maj + clic, Ctrl/Cmd + clic.
- ✅ [1] Rubber-band dans le vide ★.
- ✅ [2] Ajouter (Maj), inverser (Ctrl), retirer (Alt), avec aperçu en direct pendant le geste ★.
- ➖ [2] Lasso.
- ✅ [2] Groupes nommés = **repas** : créer (glisser vers « Repas » ou Ctrl G), renommer (double-clic), changer la couleur, supprimer (archivage).

**Glisser-déposer**
- ✅ [1] Palette → calendrier, avec retour visuel sur la zone de dépôt (colonne, créneau, entrée cible) et Échap pour annuler ★.
- ✅ [2] Redimensionnement à la poignée, aimanté par pas de 5 g ★.
- ✅ [2] Déplacer toute la sélection d'un bloc ★.
- ✅ Duplication avec une touche (Alt + glisser), suggérée par le sujet P6.
- ✅ [3] Glisser entre vues : des entrées du calendrier vers la tuile « Repas » ★.
- ➖ [2] Réordonner une liste avec aperçu animé.

**Navigation**
- ✅ [1] Pan (molette, clic du milieu, Espace + glisser) et zoom (Ctrl + molette centré sur le pointeur, + / −), avec un bouton de recentrage (0).
- ✅ [3] Zoom sémantique.
- ➖ [3] Vue d'ensemble + détail (la tuile Mois a été retirée).

**Historique**
- ✅ [1] Annuler / rétablir (zundo), Ctrl Z / Ctrl Maj Z / Ctrl Y.
- ✅ [3] Panneau d'historique : cliquer une étape pour y revenir.

**Vues secondaires**
- ⚠️ [1] Vues secondaires coordonnées affichables / masquables : **à refaire** (il ne reste que le catalogue repliable ; il en faut au moins 2).
- ✅ [1] Liens en temps réel :
  - survol d'une entrée → colonne du jour dans la carte des nutriments ;
  - survol d'un aliment ou d'un repas → les entrées qui le contiennent sont surlignées ;
  - survol d'une case de la carte des nutriments → colonne du calendrier, et inversement.
- ⚠️ [2] Manipulation directe dans une vue secondaire (à refaire avec la future vue) :
  - glisser la colonne « Obj. » de la carte des nutriments (★, pointer capture) change l'objectif et le retour de contrainte du calendrier suit ;
  - un clic sur une case sélectionne le jour.
- ➖ [3] Disposition des tuiles redimensionnable ou déplaçable.

**Autres**
- ✅ [2] Menu contextuel et raccourcis clavier, avec une liste visible dans la tuile Aide (touche ?).
- ✅ [2] Performance : 218 k aliments fluides (voir « Performance du catalogue »).
- ✅ [3] Sauvegarde et restauration : persist + export/import JSON, **validés** (voir Sécurité).
- ✅ [3] Fonctionnalité originale : recherche + surlignage des entrées qui correspondent dans le calendrier ; retour de contrainte **projeté pendant le geste** (totaux du pied de colonne recalculés en direct, en rouge si l'objectif est dépassé).

## Sauvegarde (persist, export, import)

- `utils/validate.ts` est maintenant **tolérant** : une entrée, un repas ou une note invalide est ignoré (et compté), les nombres sont bornés, un objectif invalide reprend sa valeur par défaut. Avant, une seule valeur hors limites (par exemple une portion de plus de 10 kg après un redimensionnement) faisait rejeter toute la sauvegarde au rechargement.
- Les portions sont bornées à 5 kg dans les action creators, donc la sauvegarde reste toujours valide.
- Export : le lien est ajouté au document et l'URL est libérée plus tard (Firefox ignore un lien détaché ; libérer l'URL tout de suite peut annuler le téléchargement).
- Import : message clair (fichier illisible, pas un espace de travail, nombre d'éléments ignorés), annulable avec Ctrl Z.
- Les ids utilisent `crypto.randomUUID` quand il existe (https ou localhost), sinon un id de secours : l'app marche aussi ouverte depuis une adresse réseau.

## Sécurité

- **Ce qui vient de l'extérieur est reconstruit.** `utils/validate.ts` recrée le contenu de localStorage et des fichiers importés champ par champ. On vérifie les types, les formats de date et de couleur, des tailles maximales, et les chemins d'icônes, limités à `/openmoji/…`. En cas de doute, rien n'est chargé.
- **L'import est limité à 5 Mo.**
- **Les noms ne sont jamais injectés en HTML.** Ce sont des chaînes rendues par React, donc échappées.

## Limites et pistes

- **Les notes (`notes`) ne sont pas encore affichées.**
- **`pruneSelection` n'est pas branchée** : les sélecteurs ignorent les ids qui n'existent plus.
- **Supprimer un repas l'archive.** Le `meals/deleted` en cascade de `calendar` n'est pas utilisé par l'interface.
- **Quelques noms Open Food Facts sont entourés de guillemets** (`"AGAR AGAR ""COOK"""`). C'est à nettoyer dans `simplify_data.py` : retirer les guillemets extérieurs et remplacer `""` par `"`.
- **Portion par défaut au dépôt : 100 g ou 100 mL.**
