# Modifications et points restant à traiter

## Ajouté dans cette version du code

- Le bouton Aide ouvre maintenant une fenêtre qui explique les interactions.
- La navigation propose « Aujourd’hui », la semaine précédente/suivante et le mois précédent/suivant.
- Le calendrier peut être zoomé avec Ctrl/Cmd + molette (de 65 % à 180 %) ou par double-clic dans une case (zoom alterné).
- Les aliments placés dans le calendrier sont affichés sous forme d’icônes compactes ; leur nom et leur portion apparaissent au survol.
- Les aliments placés au même jour et à la même heure sont empilés verticalement plutôt que de se masquer.
- Un compositeur permet de créer un repas nommé à partir de plusieurs aliments et de les ajouter ensemble au même jour et à la même heure. Les entrées partagent un identifiant de groupe et sont conservées dans le stockage local.
- Un bilan mensuel et son graphique par périodes du mois ont été ajoutés ; le bilan hebdomadaire existant est conservé.
- Le libellé horaire est décalé dans sa ligne pour éviter que `00:00` soit collé au bord supérieur.

## À terminer avant mise en production

### Synchronisation entre connexions/appareils

La sauvegarde locale existante continue de fonctionner dans le même navigateur. Elle ne synchronise pas les données entre navigateurs, appareils ou comptes. Le projet a bien Payload CMS, mais l’archive ne montre qu’une collection d’authentification `admins`, pas de comptes d’utilisateurs du planificateur. Il faut donc définir l’authentification utilisateur, créer une collection privée de données de planning liée à cet utilisateur, puis remplacer/compléter le `localStorage` par des routes serveur protégées. Ne pas exposer les repas d’un utilisateur à un autre.

### Objectifs nutritionnels automatiques

La fonction actuelle est une estimation inspirée de Mifflin–St Jeor :
- métabolisme de base estimé à partir du poids, de la taille, de l’âge et du paramètre de genre ;
- facteur d’activité simplifié `1,2 + 0,045 × heures de sport`, plafonné à `1,75` ;
- ajustement fixe selon l’objectif choisi ;
- protéines et lipides calculés à partir du poids, puis glucides calculés comme énergie restante.

Cette estimation n’est pas un calcul médical individualisé. Elle est actuellement seulement affichée dans la fenêtre Objectifs et appliquée si l’utilisateur clique sur « Utiliser cette estimation » ; elle ne se met donc pas à jour automatiquement. Elle contient aussi une borne minimale arbitraire de 1 200 kcal et un coefficient fixe pour la catégorie « non-binaire / autre », ce qui ne permet pas de considérer le résultat comme fiable. Je n’ai pas transformé cette estimation en objectif automatique ni ajouté d’objectif de perte de poids : pour un adolescent, un objectif énergétique ou de restriction doit être défini avec un professionnel de santé. Une version sûre devrait permettre de saisir des repères donnés par un professionnel et recalculer automatiquement les totaux/progressions par rapport à ces repères, sans proposer de déficit automatique.

## Vérification

Une vérification syntaxique TypeScript a été lancée sur le composant modifié. Elle ne signale pas d’erreur de syntaxe ; la vérification complète et le lancement de l’application ne sont pas possibles avec cette archive, car `package.json`, les configurations de projet et les dépendances ne sont pas fournis.
