Vision produit (pitch fonctionnel)
Une application d’apprentissage dont le cœur est un moteur de consolidation mnésique : elle transforme automatiquement n’importe quel contenu en séances de rappel actif espacées, optimise le programme via des algorithmes adaptatifs, et fournit des analytics avancés et motivants sur la progression réelle (rétention, transfert, robustesse), le tout avec une génération IA de questions/cartes contrôlable et mesurable.

---

Proposition de valeur :

1. Capture universelle : import (PDF, URL, vidéo), surlignage, notes rapides.
2. Génération guidée de questions (le cœur) :
   • l’app propose des questions de rappel actif de qualité (définitions, causalité, comparaison, application, cas).
   • l’utilisateur valide/édite en 20 secondes (contrôle qualité).
3. Révision intelligente :
   • répétition espacée adaptative (type Anki) + sessions courtes (5–15 min).
   • mélange automatique (interleaving) entre thèmes proches.
4. Apprentissage par erreurs :
   • feedback immédiat, “error log”, re-test ciblé sur les confusions.
5. Transfert vers le réel :
   • mini-cas, exercices, questions “à froid” (feuille blanche) et explication avec ses mots (self-explanation).

---

Différenciation (vs Anki, Notion, Duolingo, etc.)
• Moins de “work” que Anki : création de cartes semi-automatique + QA assistée.
• Plus de science que les apps de cours : priorité au rappel actif et à l’espacement, pas à la consommation.
• Plus actionnable que les apps de notes : chaque note doit déboucher sur des questions testables.
• Pilotage de la maîtrise : indicateurs simples et utiles (maîtrise par notion, stabilité, risques d’oubli).

---

Expérience utilisateur (le parcours en 3 gestes)

1. Ajouter : je colle un lien / j’importe un doc / je prends une note.
2. Transformer : l’app propose 10 questions “haute valeur” → je valide/ajuste.
3. Réviser : session quotidienne (7–12 min) → score + prochaines actions.

---

Fonctionnalités “signature”
• “Socratic mode” : l’app questionne en profondeur (“Pourquoi ?”, “Compare avec…”, “Donne un exemple/contre-exemple”).
• “Blur test” : avant de revoir la leçon, je dois restituer l’essentiel (effet test).
• “Confusion pairs” : détection des notions souvent confondues → exercices de discrimination.
• “Knowledge fitness score” : mesure de la robustesse (récence, difficulté, erreurs, transfert).

---

Concept de fonctionnalités :

1. Bloc A — “Science-based learning engine” (les mécaniques d’apprentissage)
   “Rappel actif + espacement + difficulté désirable, par défaut”
   A1. Séances centrées sur le rappel actif (pas la relecture)
   • Formats de rappel (gradués) :
   • Rappel libre (écrire/expliquer sans indice)
   • Question ouverte (définir, comparer, expliquer pourquoi)
   • Cloze (texte à trous) pour faits/terminologie
   • Application / mini-cas (choisir méthode, résoudre)
   • Discrimination (A vs B / confusions fréquentes)
   • Feedback immédiat et explication (si disponible) + correction guidée.
   • “Blur test” (feuille blanche) au début de certains cycles : restituer avant de revoir.
   A2. Répétition espacée adaptative (scheduler)
   • Scheduler basé sur :
   • performance utilisateur (justesse + confiance)
   • latence de réponse (proxy de maîtrise)
   • type de question (rappel libre > cloze)
   • historique d’erreurs / interférences
   • Intervalles personnalisés + anti-bachotage (limites de “cram mode” ou transformation en tests).
   A3. Interleaving & variation automatique
   • Mélange contrôlé entre notions proches (même thème) et éloignées (stabilité long terme).
   • Variation d’exemples et de contextes (même concept, cas différents) pour favoriser transfert.
   A4. “Desirable difficulties” paramétrables
   • Curseur de difficulté (mais piloté par données, pas au feeling) :
   • moins d’indices
   • plus de rappel libre
   • plus d’interleaving
   • délais plus longs si stable

---

2. Bloc B — IA de génération de cartes/questions (avec contrôle qualité)
   Slide title : “L’IA génère, l’utilisateur (ou le système) valide—qualité mesurée”
   B1. Import & compréhension du contenu
   • Ingestion multi-format : texte, PDF, URL, transcript vidéo.
   • Segmentation en unités de connaissance (“knowledge atoms”) : concepts, définitions, procédures, règles, exceptions, exemples.
   B2. Génération multi-niveaux (taxonomy de questions)
   Pour chaque “atom”, l’IA propose un set équilibré :
   • Factuel : définition, terme ↔ concept
   • Conceptuel : mécanisme, causalité (“pourquoi”)
   • Comparatif : A vs B, avantages/limites
   • Procédural : étapes, checklists
   • Application : mini-cas, exercice
   • Contre-exemples : quand ça ne s’applique pas
   • Confusions : pièges fréquents, distracteurs plausibles (si QCM)
   B3. Garde-fous qualité (essentiel en recherche)
   • Score de qualité par carte (automatique) :
   • atomicité (une idée par carte)
   • non-ambiguïté
   • testable sans contexte excessif
   • réponse courte/évaluable
   • Détection :
   • cartes “trop longues”
   • doublons
   • dépendances non couvertes (prérequis manquants)
   • Mode “Human-in-the-loop” : l’utilisateur valide/édite en rafale (workflow 30–60 sec pour 10 cartes).
   B4. Génération “adaptative”
   • L’IA régénère des variantes quand :
   • l’utilisateur échoue plusieurs fois (changer formulation/exemple)
   • confusion avec une notion voisine (cartes de discrimination)
   • maîtrise élevée (passage à questions d’application)
   B5. Traçabilité scientifique
   • Chaque carte conserve :
   • source exacte (citation, timestamp)
   • versioning (avant/après correction)
   • justification du type de question (pour analyses expérimentales)

---

3. Bloc C — Analytics avancés & motivants (progression réelle, pas “temps passé”)
   Slide title : “Mesurer la robustesse de la mémoire, pas l’activité”
   C1. KPIs de rétention et robustesse (niveau carte → notion → domaine)
   • Stability / Half-life estimée (durée probable avant oubli)
   • Forgetting risk (probabilité d’échec au prochain rappel)
   • Retrieval strength (performance récente) vs storage strength (robustesse long terme) — proxy opérationnels
   • Coverage : % de contenu réellement “testé” (pas juste lu)
   • Mastery par notion, avec intervalle de confiance (éviter faux sentiment de progrès)
   C2. Indicateurs de qualité d’apprentissage (métacognition)
   • Calibration confiance vs performance (sur/sous-confiance)
   • Temps de réponse vs exactitude (automatisation)
   • Courbes d’erreur par type (définition vs application)
   C3. Tableaux “progression motivante”
   • Learning streak (mais pondéré par qualité : rappel libre > QCM)
   • Skill tree / knowledge map : progression par prérequis
   • “Next best session” : 10 minutes aujourd’hui = X notions stabilisées
   • Badges scientifiques (non gamification vide) :
   • “7-day stability achieved”
   • “Transferred to 3 contexts”
   • “Confusion resolved” (A/B)
   C4. Analytics expérimentaux (orientation recherche)
   • A/B testing intégré :
   • interleaving vs blocking
   • open question vs cloze
   • feedback immédiat vs différé
   • intervalles différents
   • Export dataset anonymisable :
   • logs de tentatives, latence, confiance, type de carte, intervalle, résultat

---

4. Bloc D — Architecture fonctionnelle (modules)
   Slide title : “Pipeline : Ingest → Generate → Learn → Measure → Adapt”

1) Content ingestion
2) Knowledge atomization
3) IA question generation
4) Card QA + versioning
5) Adaptive scheduler
6) Learning session UI
7) Analytics engine
8) Adaptation loop (regénérer, rebalancer, replanifier)

Fonctionnalités :
Activité / Parcours MVP P0 (indispensable) — détaillé MVP P1 (important) — détaillé Hors MVP (plus tard) — générique

1. Onboarding & objectifs Créer un compte / profil local (email ou local) ; choisir objectif (ex. “mémoriser”, “réviser examen”) ; paramètres de base : minutes/jour, jours actifs, langue Tutoriel interactif “comment réviser” + réglage fin (niveau, intensité) Multi-profils, SSO, organisations
2. Créer une “matière” et un périmètre Créer un Deck / Sujet ; description ; tags simples Sous-decks / sections Bibliothèque multi-niveaux, templates par domaine
3. Créer des contenus de test (manuellement) Créer une carte Question/Réponse (texte) ; champ “réponse attendue” ; type : rappel libre (Q ouverte) ou flashcard simple ; édition/suppression Type Cloze (texte à trous) ; Type QCM (avec distracteurs manuels) ; pièces jointes simples (image) Import contenu, génération automatique, audio, latex avancé
4. Construire des “tests” (sessions) Générateur de session : “Réviser maintenant” → sélection automatique des items “dus” (à revoir) ; durée estimée ; bouton démarrer Session “mix” par sujet/tag ; limiter/forcer certains types de questions Tests longs type examen, banques de questions partagées
5. Passer un test (UX de rappel actif) Affichage question → champ réponse (ou “je révèle”) ; auto-évaluation : Correct / Incorrect (obligatoire) ; bouton “Afficher réponse” Niveau de confiance (Faible/Moyen/Fort) ; minuterie optionnelle ; “Je me suis trompé de peu” (presque) Correction automatique, reconnaissance vocale, QCM adaptatif avancé
6. Feedback immédiat & apprentissage par l’erreur Après chaque item : afficher réponse de référence ; champ “note d’erreur” (optionnel) ; action “Marquer comme confus” Erreur type (définition, confusion A/B, oubli total) ; lien “retenter tout de suite” (1 re-test max) Coach pédagogique, explications générées, remédiation automatique
7. Scheduler “intelligent” (sans IA) Algorithme spaced repetition basique : état par carte (New / Learning / Review) ; intervalle ajusté selon Correct/Incorrect ; règles simples (ex : si Incorrect → revenir en Learning + intervalle court) ; calcul “due date” Scheduler enrichi par confiance + temps de réponse (si lent → intervalle moins long) ; “leech” detection (carte trop souvent ratée) → marquer “à retravailler” Modèles avancés type FSRS, personnalisation par type de carte, interleaving automatique sophistiqué
8. Planification & charge quotidienne File d’attente du jour : nombre d’items dus ; limite quotidienne (ex : max reviews) ; estimation temps Recommandations : “si tu fais 10 min → tu stabilises X cartes” ; ajustement auto de la charge Optimisation multi-objectifs (fatigue, difficulté, priorités multi-examens)
9. Dashboard progression (motivant) Dashboard global : cards dues aujourd’hui, taux de réussite 7 jours, streak, cartes apprises ; par Deck : #New / #Learning / #Review Courbes : réussite par jour, temps passé, distribution des intervalles ; heatmap d’activité Knowledge graph, mastery par compétence, cohort analytics (B2B)
10. Analytics “mémoire” (recherche-friendly) Indicateurs simples par deck : retention rate (ex : % correct sur items revus), interval moyen, nombre d’oublis ; export CSV basique (tentatives) Risque d’oubli estimé (heuristique) ; segmentation par type de carte ; latence vs performance Modèles de forgetting curve individuels, A/B testing intégré, analytics avancés
11. Gestion des contenus (hygiène) Liste cartes, recherche texte, filtre “dus / leeches / confus” ; édition rapide Actions bulk (tagger, déplacer, suspendre) Versioning, workflows de revue, collaboration
12. Qualité & fiabilité Sauvegarde locale + sync simple (au choix) ; mode offline ; gestion des erreurs Chiffrement local, sauvegardes, reprise après crash Multi-device avancé, audit trail complet
13. Notifications & nudges Rappel quotidien configurable (“Tu as X cartes dues”) Nudges basés sur charge (“Si tu ignores aujourd’hui → +Y demain”) Nudges personnalisés, expérimentations
14. Paramètres & accessibilité Thème, taille police, raccourcis clavier (web) Mode dyslexie, contraste élevé Accessibilité avancée, localisation complète

EPIC et Fonctionnalités

E01 : Création & organisation des contenus Créer un deck
Créer une section dans un deck
Tagger les cartes
Filtrer & rechercher les cartes
Voir l’état global d’un deck
Supprimer un deck ou une section
E02 : Création & édition des cartes Créer une nouvelle carte manuellement (Q/R, image, tags)
Modifier / supprimer une carte
Afficher une carte en mode recto/verso
Ajouter des tags à une carte
Attribuer la carte à un deck/section
Dupliquer une carte
Import CSV avec format standard (excl. image)
Spécifier sens recto/verso dans l’import
Statut dynamique : new, learning, review, leech
E03 : Session de révision Lancer une session complète (Toutes cartes due + quota new)
Lancer une session rapide (timeboxée)
Afficher une carte (recto avec question uniquement)
Révéler la réponse et déclencher logique post-réponse
Auto-évaluation : Again – Hard – Good – Easy
Retest immédiat (carte notée Again revient dans la session)
Sauter une carte (“Passer”)
Affichage de barre de progression dans la session
Résumé de session : stats & feedback
E04 : Scheduler FSRS Initialisation d’une carte avec valeurs S / I / D
Log de chaque review (carte, date, réponse, évaluation, confiance)
Calculer prochain intervalle via FSRS
Mettre à jour stabilité et difficulté après chaque test
Identifier toutes les cartes “dues”
Prioriser les cartes selon le plus faible P(rappel)
Marquer une carte comme “Leech” après plusieurs échecs
Réintégration manuelle d’un leech
Gérer l’apparition des cartes “nouvelles” selon quota
Permettre à l’utilisateur de configurer ses quotas journaliers
E05 : Feedback & erreurs Enregistrement de l’auto-évaluation utilisateur
Capturer la confiance utilisateur
Affichage du bon feedback textuel après réponse
Remise de carte échouée dans la session (retest immédiat)
Marquage automatique “À retravailler” si fréquents échecs
Identification des cartes “Leech” avec suggestion utilisateur
Accès à une section dédiée “À retravailler / Leeches”
E06 : Analytics mémoire & performance Calcul de la probabilité de rappel par carte
Mise à jour dynamique de la stabilité
Affichage du taux de réussite global (glissant 7 jours)
Courbe d’évolution quotidienne (nb de cartes / % réussite)
Affichage de la “Review Load prévisionnelle”
Classement cartes par robustesse mémoire
Metrics agrégées par deck / section / tags
Score de qualité par carte (trop dur / trop facile / optimal)
Vue synthèse “Ma progression” (engagement, maîtrise, etc.)
Visualisation de la courbe d’oubli
E07 : Motivation & nudges Suivi et affichage du streak journalier
Objectif hebdomadaire personnalisable (nb cartes/stabilisé)
Challenges motivants (ex : “réviser 3 jours d’affilée”)
Notifications quotidiennes intelligentes
Rappel personnalisé en cas d’interruption
Écran “Mon engagement” (temps, assiduité, etc.)
Messages de feedback positif après bonne session
E08 : Import & export Export CSV des cartes
Export CSV des logs de review
Export complet (JSON brut inclus relations)
Import de cartes via CSV (question, réponse, tags, direction)
Import CSV avec orientation recto / verso
Limitation sécurité (ex : max 200 cartes par import)
E09 : Stockage local & fonctionnement offline Local-first + fonctionnement 100 % offline garanti
Persistance des données même après crash
Sessions et scheduler 100 % offline
Sauvegarde manuelle locale (lecture/écriture fichiers)
Préparation future à une synchronisation cloud
E10 : Paramétrage & préférences utilisateur Définir quota de cartes revues par jour
Définir quota de nouvelles cartes par jour
Activer/désactiver notifications quotidiennes
Choisir ses jours “actifs”
Activer test recto/verso au global
Choisir le mode de session par défaut
(Optionnel) Thème clair / sombre

Questions et réponses :
Vision & principes (ce qui est “non négociable”)

1. Quel est le résultat que l’app doit garantir : “retenir 80% à 30 jours”, “progresser mesurablement”, “maîtrise stable”, autre ? Apprendre des sujets de la manière la plus efficace possible, basé sur les dernières études de neuroscience. Cette progression en plus d'être efficace est également mesurable et motivante
2. Quels sont les principes pédagogiques obligatoires (par ex. rappel actif, espacement, interleaving, feedback) et ceux optionnels ? La vision de l'application est basé sur la plus grande effiacité possible d'apprentissage et donc l'ensemble des principes pédagogiques sont obligatoire. Plus précisment, l'applicaiton doit utiliser : Rappel actif + répétition espacée = le “noyau dur” le plus robuste pour mémoriser à long terme (effets reproduits dans de nombreuses études, méta-analyses incluses).
   Tester > relire/surligner : l’“effet test” (practice testing) améliore durablement la rétention, surtout avec feedback.
   Interleaving + variation (mélanger types d’exercices/exemples) améliore transfert et discrimination, au prix d’une sensation de difficulté.
   Élaboration et auto-explication (expliquer avec ses mots, relier à des connaissances) améliore compréhension et rappel, surtout en complément du rappel actif.
3. Quelle est votre position sur la gamification : zéro / légère / forte ? Qu’est-ce qui est acceptable vs “cheap” ? Gamification au maximum de ce qui est faisable
4. L’objectif “recherche fondamentale” implique-t-il une exigence de traçabilité / reproductibilité (versioning, logs complets, export) ? Non. L'objectif de recherche fondamentale est de maximiser l'apprentisage de certaines informatiosn

2) Périmètre exact du MVP (ce qu’on exclut explicitement)

5. Confirmez-vous que le MVP exclut : import PDF/URL, IA, collaboration, marketplace de decks, etc. ? Oui
6. Est-ce que le MVP doit fonctionner offline ? avec sync multi-device dès le départ ? Oui et oui
7. Plateforme visée : mobile (iOS/Android), web, ou desktop ? (ça change l’UX de saisie, notifications, offline) Ios/Android

3) Modèle de connaissance (structure des contenus)

8. Un “deck” suffit ou voulez-vous aussi : dossiers, tags, sections, cours, chapitres ? Dossier tags et section
9. Une carte “simple” : quelle structure minimale ? Question et réponse avec texte + image. Tags pour gestion des questions
10. Voulez-vous supporter des cartes recto-verso (2 sens : Q→R et R→Q) ? Oui
11. Préférez-vous une philosophie “atomicité stricte” (1 carte = 1 idée) ou laissez l’utilisateur faire des cartes plus “riches” ? Dans le MVP 1 carte = 1 idée. Dans une version cible, il faut laisser plus de choix a l'utilisateur
12. Y a-t-il un besoin de médias dès le MVP : image seulement, ou aussi audio/vidéo/fichiers ? Pas besoin de médias

4) Expérience de révision (learning session)

13. Une session de révision : durée libre ou “sessions courtes guidées” (ex 10 min) ? Il faut donner deux possibilités a l'utilisateur : 1 le fait de faire une sessions "efficace" : une session qui permet de revoir l'ensemble de ce qui doit être revu et peut importe le temps que cela prends. 2 une sessions "time boxé" ou un nombre de question limité est choisi
14. Workflow précis de la carte : afficher question → bouton “voir réponse” → auto-évaluation : Correct / Incorrect. Ajoute-t-on “Hard / Good / Easy” (style Anki) ou binaire only ? Oui
15. Souhaitez-vous capter la confiance (faible/moyenne/forte) dès le MVP ? (utile pour analytics mémoire) Oui
16. Souhaitez-vous capter le temps de réponse dès le MVP ? Non, mais il faudra le capter en cible
17. Quand l’utilisateur se trompe : que se passe-t-il immédiatement ? La carte passe en fin de session mais également dans la liste des cartes a retravailler plus régulièrement.
18. Politique après erreur : “retest immédiat” ou rappel uniquement espacé ? \nQuand l’utilisateur rate une carte, doit-on la reproposer dans la même session (après quelques autres cartes), ou uniquement à la prochaine session planifiée ? Retest immédiat + espacement : si Incorrect, la carte revient dans la même session après un court délai (ex. 5–15 cartes plus tard), puis elle repart dans le scheduler (intervalle court type 10 min/1 jour).
19. Mélange des cartes : aléatoire, par deck, ou logique “due first + new quota” ? Les cartes sont présentés dans un ordre dépendant de si l'utilisateur arrive facilement sur la carte ou non. Les cartes qui ne sont pas maitrisés sont présentés souvent et au plus la carte est réussite souvent au moins elle est présenté souvent
20. Y a-t-il un “mode examen” (sans montrer la réponse) dans le MVP ou hors MVP ? Non pas de mode examen

5) Scheduler (spaced repetition) — niveau de sophistication voulu

21. Quel modèle de scheduler (espacement) veut-on implémenter ? \nChoix de l’algorithme qui décide “quand revoir” FSRS (moderne) : plus performant mais plus complexe (paramètres, fitting)
22. Votre préférence sur le nombre de niveaux de réponse : quaternaire (Again/Hard/Good/Easy)
23. Y a-t-il une exigence “scientifique” : pouvoir comparer 2 algos (A/B) dès le MVP ? Non
24. Faut-il un contrôle utilisateur sur la charge : max reviews/jour, max new/jour, jours off ? Oui, mais avec une préconisation de l'application
25. Gestion des “leeches” (cartes qui résistent à l’apprentissage) \nQuand une carte est échouée souvent, que fait le système ? Après X échecs, un tag est ajouté sur la carte. Ces cartes tagés sont accessible depuis une section de l'application pour permetre a l'utilisateur de les retravailler

6) “Analytics mémoire” (le cœur) — ce que vous voulez voir exactement

26. Quels sont les 3–5 indicateurs que l’utilisateur doit comprendre en 10 secondes ? Son implication : le nombre de tests réalisés ces X derniers jours. Son taux de réussite et l'évolution de son taux de réussite depuis le début et/ou quelques mois.Le nombre de fiches apprise dpeuis le début
27. Souhaitez-vous mesurer “stabilité” (half-life) + probabilité de rappel à une date donnée ? \nDéfinition : la stabilité = combien de temps avant que la probabilité de rappel ne tombe sous un seuil; la probabilité = chance de réussir si testé maintenant. Oui, modèle exponentiel simple par carte : P(rappel)=e−t/S où S est la stabilité; on met à jour S après chaque review
28. Acceptez-vous que ces métriques soient estimées (modèle probabiliste/heuristique) vs “vraies” (besoin de tests spécifiques) ? Oui, pas de problème pour les estimer si besoin de le faire.
29. Quel niveau de granularité : Global, par deck, par tag
30. Visualisations attendues : Courbe d'oubli, distribution des bonnes réponses. Évolution des bonnes réponses
31. Voulez-vous un dashboard “prévisionnel” : si je ne révise pas 3 jours, impact sur risque d’oubli et charge ? Oui, bonne idée
32. Souhaitez-vous un “quality score” des cartes (même sans IA) basé sur statistiques : trop faciles, trop dures, trop fréquentes, etc. ? Oui

7) Motivation & nudges (sans tomber dans la gamification vide)

33. Qu’est-ce qui vous motive le plus : Piloter la steak des utilisateurs, des objectifs hebdos avec des chalenges et une progression de l'évolution (cf seciton spécédente)
34. Notifications : indispensables dès MVP ? lesquelles (quotidiennes, “due”, “risque d’oubli”) ? Oui, pour rappeler a l'utilisateur de réaliser sont test de la journée
35. Voulez-vous une notion de “contrat” : objectif minutes/jour ou “cartes stabilisées/semaine” ? Pas plus que les challenges et les objectifs

8) Qualité des données & protocole “recherche”

36. L’app doit-elle permettre un export complet (CSV/JSON) dès le MVP ? Avec quelles données ? Oui, un export en CSV et même un import de donnée brut pour la création des cartes.
37. Anonymisation / consentement : besoin dès MVP ? Non
38. Voulez-vous un mode “étude” : randomiser conditions (ex. interleaving vs blocking) Non

9) Contraintes d’usage & ergonomie

39. L’utilisateur type crée ses cartes : sur mobile (rapide) ou sur desktop (confort) ? Mobile MAIS avec un certain confort et personalisation comme sur descktop. Les utilisateurs sont avertis et intelligents
40. Avez-vous besoin de raccourcis : duplication de cartes, ajout en masse, import CSV minimal ? Import CSV, pas d'autres besoin
41. Accessibilité : taille police, dark mode, etc. dès MVP ? Non

10) Sécurité, stockage, architecture (au niveau produit)

42. Stockage : local first ? cloud first ? hybride ? Local first pour l'instant. A faire potentiellement évoluer plus tard
43. Sync multi-device : MVP ou hors MVP ? Hors MVP mais important pour la cibke
44. Tolérance à la perte de données : exigences (backup, historique) ? Pas pour le MVP
