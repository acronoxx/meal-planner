# Structure du projet — Table d’Alexis

## Vue d’ensemble

Le projet est une application Next.js avec deux espaces :
- l’interface publique du planificateur de repas ;
- l’administration Payload CMS, notamment pour le catalogue d’aliments.

Le code fourni dans l’archive est un extrait du projet : il ne contient pas `package.json`, les fichiers de configuration Next/TypeScript, ni les variables d’environnement. Il n’est donc pas possible de lancer une compilation fiable à partir de cette archive seule.

## Fichiers principaux

| Fichier | Rôle |
|---|---|
| `src/app/(frontend)/page.tsx` | Point d’entrée de la page. Charge le catalogue d’aliments, calcule le lundi de la semaine courante et transmet les données au planificateur. |
| `src/app/(frontend)/meal-planner.tsx` | Composant client principal : calendrier, glisser-déposer, recherche, quantités, objectifs, totaux, modales et interactions. C’est actuellement le fichier le plus volumineux et le plus couplé. |
| `src/app/(frontend)/styles.css` | Styles globaux et styles spécifiques à la barre de défilement du calendrier. |
| `src/app/(frontend)/layout.tsx` | Layout HTML du site, métadonnées, favicon, scripts personnalisés et analytics. |
| `src/lib/food-data.ts` | Lit et analyse `data/simplifiedData.csv`, transforme les lignes CSV en objets `PlannerFood` et met le résultat en cache côté serveur. |
| `src/lib/food-emojis.ts` / `food-emojis.json` | Associe les aliments à leurs emojis et fournit le chemin des icônes OpenMoji. |
| `src/collections/Foods.ts` | Schéma Payload de la collection des aliments : nom, catégorie, portion et valeurs nutritionnelles. |
| `src/collections/Admins.ts` | Collection d’authentification des administrateurs Payload. |
| `src/collections/Media.ts`, `Folders.ts`, `Tags.ts` | Collections de gestion des médias. |
| `src/payload.config.ts` | Assemble les collections et configure Payload CMS. |
| `src/app/(payload)/...` | Routes et layout de l’administration Payload (API, GraphQL, interface admin). |
| `data/simplifiedData.csv` | Catalogue simplifié lu par l’application au démarrage. |
| `data/data.csv`, `data/data.meta.json`, `data/aliments_icones.csv` | Jeux de données complémentaires présents dans l’archive ; ils ne sont pas directement lus par `food-data.ts`. |
| `public/openmoji/*.svg` | Fichiers d’icônes affichés dans l’interface. |

## Flux de données actuel

1. `page.tsx` appelle `loadCsvFoods()`.
2. `food-data.ts` lit `data/simplifiedData.csv` et convertit chaque ligne en aliment.
3. `page.tsx` transmet la liste au composant `MealPlanner`.
4. `meal-planner.tsx` conserve les aliments planifiés et les objectifs dans l’état React.
5. Les entrées et les objectifs sont enregistrés dans `localStorage` sous `alexis-meal-entries` et `alexis-meal-goals`.
6. Les totaux journaliers et hebdomadaires sont recalculés à partir des entrées et des valeurs nutritionnelles du catalogue.

## Limites techniques repérées

- `meal-planner.tsx` mélange affichage, calculs, stockage, interactions et modales. Il devrait être découpé en composants et hooks.
- Les données du planning sont enregistrées dans le navigateur, pas dans un compte utilisateur ni dans la base Payload.
- `Admins` authentifie les administrateurs Payload ; le code fourni ne montre pas de système de comptes utilisateur pour les personnes qui utilisent le planificateur.
- Le calcul des objectifs est une estimation de type Mifflin–St Jeor : métabolisme de base, facteur d’activité simplifié, puis ajustement selon l’objectif. Il n’est pas validé médicalement et ses coefficients ne suffisent pas à établir un besoin individuel. Il ne faut pas l’utiliser pour fixer automatiquement des objectifs de restriction alimentaire, en particulier pour un mineur.
- Les données CSV et les collections Payload constituent deux sources possibles pour le catalogue ; la page utilise d’abord le CSV et ne consulte Payload qu’en repli.

## Restructuration recommandée

Une structure cible plus lisible serait :

```text
src/
  app/
    (frontend)/
      page.tsx
      layout.tsx
      styles.css
    (payload)/
      ...
  features/
    planner/
      components/
        PlannerHeader.tsx
        WeekCalendar.tsx
        CalendarEntry.tsx
        FoodSidebar.tsx
        MealComposer.tsx
        DailySummary.tsx
        GoalsPanel.tsx
        HelpDialog.tsx
      hooks/
        usePlannerEntries.ts
        useCalendarNavigation.ts
        useCalendarZoom.ts
      lib/
        dates.ts
        nutrition.ts
        planner-storage.ts
      types.ts
  lib/
    food-data.ts
    food-emojis.ts
  collections/
    Foods.ts
    PlannerData.ts
    ...
```

Ordre conseillé :
1. Extraire les types et calculs purs (`types.ts`, `nutrition.ts`, `dates.ts`).
2. Extraire le stockage dans `usePlannerEntries` / `planner-storage`.
3. Découper les grandes zones d’interface en composants.
4. Ajouter une collection Payload liée à un utilisateur authentifié pour la synchronisation multi-appareils.
5. Ajouter des tests sur les conversions de portions, les totaux et les changements de semaine/mois.
