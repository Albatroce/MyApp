🧪 TEST E01-T01

test_id: "E01-T01"
test_name: "Créer un nouveau deck avec une section vide"
type: "Nominal"
description: |
Vérifie qu’un utilisateur peut créer un nouveau deck avec une section initiale nommée “Introduction” et que ce deck est listé correctement dans l'écran "Mes Decks".
steps:

Lancer l'application.
Aller dans la vue "Mes Decks".
Cliquer sur "Créer un Deck".
Saisir le nom “Biologie - Cellule”.
Ajouter une description facultative.
Cliquer sur "Créer le Deck".
Cliquer sur "Créer une Section".
Saisir "Introduction" comme nom de section dans la modale.
Appuyer sur "Créer".
expected_results:
Le nouveau deck "Biologie - Cellule" apparaît dans "Mes Decks".
Il contient une section “Introduction”.
Le deck est vide (aucune carte affichée).
🧪 TEST E01-T02

test_id: "E01-T02"
test_name: "Créer un deck, ajouter une section et y ajouter une carte"
type: "Nominal"
description: |
Vérifie la possibilité de structurer un deck en sous-sections et de vérifier l’attribution correcte d’une carte à une section spécifique.
steps:

Créer un deck “Psychologie”.
Ajouter deux sections : “Mémoire” et “Apprentissage”.
Aller sur la section “Apprentissage”.
Cliquer sur "Créer une Carte".
Saisir le champ question : “Qu’est-ce que le conditionnement opérant ?”
Saisir réponse : “C’est un type d’apprentissage basé sur récompenses et punitions.”
Cliquer sur "Créer la Carte".
expected_results:
La carte est bien visible uniquement dans la section "Apprentissage".
Le deck contient exactement deux sections.
Le nombre de cartes dans la section “Apprentissage” est de 1, et 0 dans “Mémoire”.
🧪 TEST E01-T03

test_id: "E01-T03"
test_name: "Supprimer un deck avec sections et cartes"
type: "Complexe"
description: |
S’assure que supprimer un deck entraîne la suppression de toutes ses sections et cartes associées.
steps:

Créer un deck à supprimer (ex: “Accident-test”).
Ajouter une section “Chapitre 1”.
Ajouter 3 cartes dans cette section.
Depuis la page "Mes Decks", appuyer sur "Suppr" à côté du deck.
Confirmer la suppression avec le message de confirmation.
expected_results:
Le deck "Accident-test" n'apparaît plus dans "Mes Decks".
Aucune carte ou section associée n’est retrouvée dans la recherche globale.
🧪 TEST E01-T04

test_id: "E01-T04"
test_name: "Recherche de cartes par mots-clés et tags"
type: "Nominal"
description: |
Valide que le moteur de recherche peut filtrer par contenu textuel et tags de cartes.
steps:

Créer un deck “Anatomie”.
Créer 3 cartes dans une section “Nerfs” :
Q1 : “Quel est le rôle du nerf vague ?” — taggée “important”
Q2 : “Cerveau reptilien : définition” — taggée “notion”
Q3 : “Quel organe est innervé par le nerf vague ?” — taggée “nerf vague”
Aller dans la recherche.
Rechercher “nerf vague”.
Appliquer le filtre “tag : important”.
expected_results:
Seule la carte Q1 est retrouvée.
Les filtres combinés sont enregistrables ou réinitialisables.
🧪 TEST E01-T05

test_id: "E01-T05"
test_name: "Créer une section avec un nom vide (erreur utilisateur)"
type: "Exception"
description: |
Tester le comportement de l’interface lorsqu’un utilisateur tente de créer une section sans nom.
steps:

Créer un deck “Éthique”.
Cliquer sur "Créer une Section".
Laisser le champ nom vide dans la modale.
Cliquer sur "Créer".
expected_results:
La section n'est pas créée (le bouton "Créer" ne fait rien si le champ est vide).
La modale reste ouverte tant qu'un nom n'est pas saisi.
🧪 TEST E01-T06

test_id: "E01-T06"
test_name: "Recherche vide ou mot inexistant"
type: "Exception"
description: |
Tester que la recherche ne plante pas et affiche zéro résultat si le terme n’existe pas.
steps:

Accéder à la recherche.
Taper un terme non présent dans la base (ex : “abracadabra”).
Lancer la recherche.
expected_results:
Zéro carte affichée.
Message explicite : "Aucune carte trouvée" avec le sous-texte "Essayez de modifier vos critères de recherche".
🧪 TEST E01-T07

test_id: "E01-T07"
test_name: "Réorganisation des sections dans un deck"
type: "Complexe"
description: |
Vérifie que l’utilisateur peut réordonner les sections dans un deck, par glisser-déposer ou via menu d’ordre.
steps:

Créer un deck “Chimie” avec sections “Bases”, “Avancé”, “Réactions”.
Réorganiser en : “Réactions”, “Bases”, “Avancé”.
Sauvegarder/réfresh si besoin.
expected_results:
L’ordre affiché correspond bien à la nouvelle organisation.
Les cartes dans chaque section ne sont pas perdues ou déplacées.
🧪 TEST E01-T08

test_id: "E01-T08"
test_name: "Créer deux decks avec noms identiques (autorisé ?)"
type: "Exception/Complexe"
description: |
Vérifie si l’interface permet la création de decks portant des noms strictement identiques, ou lève une erreur.
steps:

Créer un deck “Médecine”.
Essayer de créer un second deck “Médecine”.
expected_results:
Si interdit : message “Ce nom existe déjà” et refus de validation.
Si permis : lister clairement les deux noms avec distinction par ordre ou ID.
🧪 TEST E01-T09

test_id: "E01-T09"
test_name: "Modification du nom d’un deck déjà existant"
type: "Nominal"
description: |
L’utilisateur doit pouvoir modifier le nom et/ou la description d’un deck existant, puis voir les changements immédiatement répercutés.
steps:

Créer un deck nommé “Physique - brouillon”.
Depuis la fiche du deck, cliquer sur "Éditer" sur une carte ou modifier les informations du deck.
Renseigner : "Physique - Optique".
expected_results:
Le deck se met immédiatement à jour dans "Mes Decks".
Le nouveau nom est conservé dans la navigation, les filtres, les cartes.

🧪 TEST E02-T01
test_id: "E02-T01"
test_name: "Créer une carte avec texte minimum (question/réponse)"
type: "Nominal"
description: |
Vérifie qu’un utilisateur peut créer une carte contenant uniquement du texte en utilisant le formulaire, avec sauvegarde réussie.
steps:

Aller dans un deck existant ou en créer un.
Cliquer sur "Créer une Carte".
Saisir une question : “Définir l’osmose”.
Saisir une réponse : “Le passage de l’eau à travers une membrane semi-perméable.”
Laisser les champs "URL image", "tags" et "direction" vides (valeurs par défaut).
Cliquer sur "Créer la Carte".
expected_results:
La carte est bien enregistrée dans la section active du deck.
Elle est visible dans la liste.
Elle est testable dans une session.
🧪 TEST E02-T02
test_id: "E02-T02"
test_name: "Créer une carte avec image + tags + direction ‘recto seulement’"
type: "Nominal - enrichi"
description: |
Examine les options supplémentaires disponibles à la création d’une carte : ajout d'image, tag et choix de sens "question → réponse uniquement".
steps:

Depuis un deck existant, cliquer sur "Créer une Carte".
Dans le champ question : “Où se situe l’hippocampe dans le cerveau ?”
Saisir l'URL d'une image associée (format JPG ou PNG).
Rédiger une réponse : "Dans le lobe temporal médian."
Ajouter les tags "anatomie", "cerveau", "hippocampe".
Sélectionner "Test recto" comme direction.
Cliquer sur "Créer la Carte".
expected_results:
La carte contient bien une image dans la vue recto.
Les 3 tags sont visibles sous forme de badges.
Le champ "direction" est bien fixé à "Test recto".
🧪 TEST E02-T03
test_id: "E02-T03"
test_name: "Empêcher la création d’une carte avec champ vide"
type: "Exception / validation"
description: |
Validation du formulaire : empêcher que la carte soit sauvegardée si l’un des champs obligatoires (question ou réponse) est vide.
steps:

Ouvrir le formulaire de création de carte.
Entrer une question sans saisir de contenu dans "réponse".
Cliquer sur "Créer la Carte".
expected_results:
La carte n'est pas sauvegardée.
Une alerte affiche : "Veuillez saisir la question et la réponse".
Le formulaire reste ouvert pour correction.
🧪 TEST E02-T04
test_id: "E02-T04"
test_name: "Modifier une carte existante"
type: "Nominal"
description: |
Permet de vérifier que l’utilisateur peut modifier le contenu d’une carte (sans changement de deck/section).
steps:

Aller dans un deck contenant une carte quelconque.
Ouvrir la carte → cliquer sur "Modifier".
Changer la question : “Définition d’osmose” → “Qu’est-ce que l’osmose inverse ?”
Changer la réponse.
Ajouter un nouveau tag : "processus".
Cliquer sur "Mettre à Jour".
expected_results:
Les modifications sont reflétées immédiatement dans la liste des cartes.
À la lecture ou session future, la carte modifiée est utilisée.
🧪 TEST E02-T05
test_id: "E02-T05"
test_name: "Supprimer une carte définitivement"
type: "Nominal"
description: |
Vérifie que l’utilisateur peut supprimer une carte spécifique et que sa suppression est définitive.
steps:

Aller dans un deck contenant ≥1 carte.
Cliquer sur "Suppr" à côté de la carte, ou ouvrir la carte et utiliser "Supprimer la Carte".
Confirmer dans la boîte de dialogue ("Supprimer").
expected_results:
La carte n’est plus visible dans la section.
Elle ne réapparaît pas dans les futures sessions.
Son contenu n’est pas visible ailleurs (dashboard, analytique).
🧪 TEST E02-T06
test_id: "E02-T06"
test_name: "Choisir sens recto / verso lors de création"
type: "Nominal / variation test"
description: |
Vérifie que les contrôles permettent d’indiquer dès la création si la carte sera testée en recto seul, verso seul ou dans les deux sens.
steps:

Créer une carte avec un tag “test double sens”.
Sélectionner la direction "Test les deux".
Cliquer sur "Créer la Carte".
Aller dans une session de révision dédiée.
Vérifier que cette carte est proposée dans les deux sens à des moments différents.
expected_results:
Les deux versions de la carte sont générées.
La direction est bien enregistrée dans les métadonnées.
🧪 TEST E02-T07
test_id: "E02-T07"
test_name: "Dupliquer une carte existante et la modifier"
type: "Complexe"
description: |
Vérifie qu’un utilisateur duplique une carte existante pour créer une variante ou reformulation différente.
steps:

Aller dans un deck → lister les cartes.
Cliquer sur “Dupliquer” pour une fiche donnée.
Modifier uniquement le champ réponse.
Cliquer sur "Mettre à Jour" avec un nouveau tag "variation".
expected_results:
Deux cartes distinctes apparaissent dans la section.
La carte dupliquée porte un ID distinct.
Les différences sont visibles (réponse, tag).
🧪 TEST E02-T08
test_id: "E02-T08"
test_name: "Importer un fichier CSV de cartes via template"
type: "Nominal"
description: |
Tester si un fichier CSV respectant la structure fournie (colonnes : question, réponse, tag, section) est bien importé.
steps:

Télécharger le modèle CSV si fourni.
Créer un fichier .csv de test avec 3 cartes.
Depuis la fiche du deck, aller dans "Options du deck" > "Importer (CSV)".
Coller le contenu CSV.
Cliquer sur "Importer".
expected_results:
Les 3 cartes importées sont visibles dans la bonne section du deck.
Les tags sont ajoutés.
Aucune ligne ignorée.
🧪 TEST E02-T09
test_id: "E02-T09"
test_name: "Importer un CSV contenant des erreurs"
type: "Exception"
description: |
Teste la robustesse du système si certaines lignes de l’import sont mal formées (ex : champ vide, type incorrect).
steps:

Créer un fichier CSV avec :
→ Ligne 1 : carte complète
→ Ligne 2 : carte avec réponse manquante
→ Ligne 3 : carte avec section inexistante
Coller le CSV et cliquer sur "Importer".
expected_results:
Rapport d'import clair dans "Résultats de l'import" : cartes importées et erreurs listées
Messages d'erreur ligne par ligne (ex: "Ligne X : erreur")
La carte réussie est ajoutée dans la bonne section

🧪 TEST E03-T01
test_id: "E03-T01"
test_name: "Démarrer une session complète avec cartes dues"
type: "Nominal"
description: |
Vérifie que lorsqu’une session complète est lancée, seules les cartes dues selon le scheduler + un quota de cartes nouvelles sont proposées.
steps:

Renseigner un deck “Physiologie” avec 5 cartes déjà existantes, dont 3 dues et 2 nouvelles.
Depuis l'accueil, cliquer sur "Lancer une Session".
Lancer la session.
Réaliser la révision de chaque carte : révéler réponse, sélectionner un niveau (ex : Good / Easy).
Terminer la session et accéder au résumé.
expected_results:
3 cartes dues sont systématiquement proposées.
Jusqu’à 2 nouvelles cartes apparaissent selon quota quotidien.
La session s’achève et le score de réussite est retourné.
L’écran résumé indique : nb cartes revues, % de bonne réponse, nb de nouvelles, nb d’Again.
🧪 TEST E03-T02
test_id: "E03-T02"
test_name: "Démarrer une session rapide (timeboxée à 5 minutes)"
type: "Nominal"
description: |
Teste la capacité à limiter une session dans un temps imparti avec des cartes prioritaires dues.
steps:

Depuis les paramètres, configurer le "Mode de session par défaut" en "Session timeboxée" avec un temps de 5 minutes.
Depuis l'écran d'accueil, cliquer sur "Lancer une Session".
Démarrer la session.
Répondre à autant de cartes que possible en sélectionnant un score à chaque fois.
Laisser le temps s’écouler si besoin.
expected_results:
Un minuteur s'affiche au format "⏱ MM:SS".
La session s'arrête automatiquement à 5 minutes.
Seule une partie des cartes dues est couverte.
L'écran "Session terminée !" s'affiche avec le résumé.
🧪 TEST E03-T03
test_id: "E03-T03"
test_name: "Retest immédiat d’une carte notée Again"
type: "Complexe"
description: |
Vérifie qu’une carte échouée (note Again) revient dans la même session (espacement court).
steps:

Créer un deck avec 5 cartes déjà dues.
Lancer une session complète.
Répondre à la deuxième carte avec "Again".
Répondre normalement aux 5 cartes suivantes.
Observer si la carte échouée apparaît à nouveau avant la fin de la session.
expected_results:
La 2e carte réapparaît après environ 5 à 10 autres interventions.
Elle se comporte comme une carte encore “à revoir”.
Elle est loggée deux fois dans l’historique de session.
🧪 TEST E03-T04
test_id: "E03-T04"
test_name: "Afficher une carte, révéler réponse et évaluer"
type: "Nominal"
description: |
Teste le déroulement standard d’une carte dans une session (recto, révélation, évaluation).
steps:

Démarrer une session dans n’importe quel deck.
Lire la question (recto).
Cliquer sur "Afficher la réponse".
Observer le champ réponse (verso).
Choisir le bouton correspondant à l’auto-évaluation (Again, Hard, Good, Easy).
expected_results:
La carte passe bien par les étapes : question → réponse → feedback.
Tous les boutons sont visibles et cliquables.
La réponse est correcte et complète.
🧪 TEST E03-T05
test_id: "E03-T05"
test_name: "Comportement de la barre de progression"
type: "Nominal / UX"
description: |
Vérifie l’affichage dynamique et mise à jour de la barre de progression pendant une session.
steps:

Démarrer une session complète avec 6 cartes.
Observer la progression visuelle.
Répondre à 1 carte.
Répondre à une 2e carte.
expected_results:
Le compteur passe de "1 / 6" → "2 / 6" → "3 / 6".
Elle est continue ou par paliers selon design.
Elle est visible sans gêner l’UX.
🧪 TEST E03-T06
test_id: "E03-T06"
test_name: "Passer une carte (Skip)"
type: "Exception / UX"
description: |
Permet de tester qu’un utilisateur peut exclure temporairement une carte de la révision sans évaluer sa réponse.
steps:

Pendant une session active, cliquer sur “Passer” pour une carte (bouton visible).
Continuer la session normalement.
Terminer la session.
expected_results:
La carte passée n’apparaît pas dans le résumé final.
Elle est toujours marquée "due" en session suivante.
Elle n’impacte ni le score ni la stabilité du scheduler.
🧪 TEST E03-T07
test_id: "E03-T07"
test_name: "Ajouter évaluation de confiance après réponse"
type: "Nominal"
description: |
Vérifie que l’utilisateur peut sélectionner une évaluation non cognitive de "Ma confiance :" après avoir répondu à une carte (Basse / Moyenne / Haute).
steps:

Démarrer une session.
À la 1re carte : révéler la réponse.
Sous "Ma confiance :", sélectionner "Basse".
Sélectionner la réponse “Hard”.
expected_results:
La confiance est enregistrée avec l’évaluation.
Accessible dans les logs ou résumé de session si affiché.
🧪 TEST E03-T08
test_id: "E03-T08"
test_name: "Consulter le résumé de session après révision"
type: "Nominal"
description: |
Teste l’affichage de l’écran résumé après avoir terminé une session complète ou rapide.
steps:

Compléter une session complète (≥5 cartes).
Sélectionner divers niveaux de réponses (Good, Again, Easy).
Aller jusqu’à la fin.
expected_results:
L'écran "Session terminée !" affiche : "Cartes révisées :", "Taux de succès :", "Temps passé :", et la distribution Again/Hard/Good/Easy.
Les leeches éventuels apparaissent.
Le bouton "Voir les erreurs (X)" affiche la liste des cartes échouées.
🧪 TEST E03-T09
test_id: "E03-T09"
test_name: "Session interrompue → reprise automatique"
type: "Exception / robuste"
description: |
Étudie le comportement du système lors d’une session brutalement interrompue (ex : fermeture d’app ou crash).
steps:

Lancer une session normale.
Réaliser 2 cards sur 6.
Forcer une fermeture d’application (ou crash simulé).
Rouvrir l’app.
expected_results:
Une pop-up “Reprendre votre session ?” s'affiche.
Les cartes déjà passées sont ignorées.
Reprise sans doublon.
🧪 TEST E03-T10
test_id: "E03-T10"
test_name: "Aucune carte due → message spécifique"
type: "Exception UX"
description: |
Vérifie que lorsque aucune carte n’est due au moment du test, l’app ne laisse pas démarrer de session vide et informe correctement l’utilisateur.
steps:

Réviser toutes les cartes jusqu’à atteindre 0 due.
Cliquer sur "Lancer une Session".
expected_results:
L'écran affiche le message : "Aucune carte à réviser".
L’utilisateur est redirigé ou invité à consulter ses progrès.

🧪 TEST E04-T01
test_id: "E04-T01"
test_name: "Initialisation d’une carte : stabilité, intervalle, difficulté"
type: "Nominal"
description: |
Vérifie qu’une nouvelle carte (jamais testée) reçoit lors de sa création les paramètres initiaux FSRS attendus : stabilité S₀, intervalle = 0, difficulté = moyenne (0.5 à 0.6 selon paramétrage).
steps:

Créer une carte dans un nouveau deck.
Ne pas la réviser.
Accéder aux métadonnées internes via debug/dev menu ou export.
expected_results:
La carte comporte : stability ≈ 0.3 à 0.5, interval = 0, difficulty ≈ 5 (échelle FSRS 1 à 10).
due_date non définie tant que la première révision n’est pas faite.
🧪 TEST E04-T02
test_id: "E04-T02"
test_name: "Révision initiale : effet sur S, I, due_date"
type: "Nominal"
description: |
Vérifie que la première révision réussie déclenche la planification d’une nouvelle date de révision.
steps:

Créer une carte “récente” (New).
Démarrer une session.
Répondre “Good”.
Accéder ensuite au journal ou à l’export de carte.
expected_results:
La carte passe en statut “Learning” → “Review”.
Un intervalle (ex : 1 jour, 2 jours) est attribué.
La due_date est fixée à current_date + interval.
🧪 TEST E04-T03
test_id: "E04-T03"
test_name: "Répondre ‘Again’ à une carte : réinitialisation de la stabilité"
type: "Nominal / Exception"
description: |
Vérifie que cocher “Again” remet la carte en début de courbe d’apprentissage avec stabilité et intervalle courts.
steps:

Prendre une carte en statut “Review” (déjà consolidée).
Répondre “Again”.
Vérifier les nouveaux paramètres attribués.
expected_results:
stability est réinitialisée vers ≈ 0.2 à 0.4 (plus bas qu’au départ).
interval est fortement raccourci : 10 à 30 minutes.
difficulty augmente légèrement en réponse à l’erreur.
🧪 TEST E04-T04
test_id: "E04-T04"
test_name: "Good / Easy successives : croissance stabilité / intervalle"
type: "Complexe"
description: |
Vérifie que plusieurs réponses positives consécutives (Good, Easy) augmentent les intervalles de rappel prévus, et donc la stabilité mémorielle d’une carte.
steps:

Réviser une carte 3 fois de suite :
J0 → Good
J2 → Good
J5 → Easy
A chaque étape, exporter ou observer les valeurs de : stability, intervalle, next_due_date
expected_results:
Intervalle augmente de manière exponentielle : 1j → 3j → 8j+
Stability passe de 0.3 à 0.9+ (en jours de demi-vie)
La date due est de plus en plus distante.
🧪 TEST E04-T05
test_id: "E04-T05"
test_name: "Calcul de la probabilité de rappel pour une carte en Review"
type: "Calcul FSRS"
description: |
Vérifie que le système calcule bien P(recall) = e^(–t/S) avec ‘t’ = temps depuis dernier test (en jours) et 'S' = stabilité.
steps:

Prendre une carte : last_review il y a 4 jours, stabilité = 6.
Demander le calcul "P".
expected_results:
P(recall) ≈ e^(-4/6).
À remplacer dynamiquement par les vrais chiffres (ex. P ≈ 51.6%).
🧪 TEST E04-T06
test_id: "E04-T06"
test_name: "Gérer une carte oubliée plusieurs fois : tag Leech après N échecs"
type: "Exception gérée"
description: |
Vérifie que l'oubli d'une même carte ≥ N fois (paramètre) mène à l'application du tag système “Leech”.
steps:

Réviser la même carte 6 fois avec la réponse “Again”.
Observer les changements de statut.
expected_results:
L’app affiche une notification “Carte souvent oubliée : identifiée comme Leech”.
La carte reçoit un tag “Leech” automatique.
Elle est exclue des prochaines sessions normales.
🧪 TEST E04-T07
test_id: "E04-T07"
test_name: "Réintégrer une carte marquée Leech"
type: "Nominal"
description: |
Vérifie que l’utilisateur peut consulter ses leeches, sélectionner une carte, l’éditer (ou non) et demander sa réintégration dans le scheduler.
steps:

Aller dans "Cartes à retravailler" (depuis "Mon engagement" > "Cartes à retravailler").
Cliquer sur une carte leech.
Cliquer sur "Réintégrer".
expected_results:
La carte retourne en “Learning”.
Elle est reprogrammée à très court terme (demi-intervalle ou +10 min).
🧪 TEST E04-T08
test_id: "E04-T08"
test_name: "Limiter le nombre de cartes nouvelles par jour"
type: "Nominal / paramétrable"
description: |
Vérifie que la valeur de nouveaux decks à introduire par jour est bien respectée.
steps:

Paramétrer “5 cartes nouvelles max / jour”.
Avoir 10 cartes “New” prêtes.
Lancer une session complète.
expected_results:
Exactement 5 cartes nouvelles apparaissent.
Les autres sont repoussées au lendemain.
L’estimation “Prochaines cartes demain : N” est affichée si nécessaire.
🧪 TEST E04-T09
test_id: "E04-T09"
test_name: "Modifier les quotas journaliers et vérifier application"
type: "Nominal / préférences utilisateur"
description: |
Vérifie que si l’utilisateur modifie ses préférences (quota daily de reviews ou new), ces valeurs sont respectées dès la prochaine session.
steps:

Paramétrer : 10 cartes maximum / jour ; 0 “new”.
Lancer une session dans un deck contenant plus de 20 dues et de nombreuses New.
expected_results:
La session contient ≤10 cartes.
Aucune carte “New” n’est incluse.
Les cartes restantes repassent “due” le lendemain.
🧪 TEST E04-T10
test_id: "E04-T10"
test_name: "Aucune carte new/due aujourd’hui : scheduler inactif"
type: "Exception silencieuse"
description: |
Vérifie que si tout a été révisé à temps et qu’aucune carte n’est due aujourd’hui, le scheduler rend une session vide proprement.
steps:

Réviser toutes les cartes d’un deck.
Attendre que aucune carte ne soit due.
Cliquer sur "Lancer une Session".
expected_results:
Message affiché : "Aucune carte à réviser".
L’app ne propose pas de carte inutilement.

📦 EPIC E05 — Feedback utilisateur immédiat & gestion des erreurs

Cet EPIC couvre toutes les interactions utilisateur liées à :

L’auto-évaluation (niveau de réussite perçue : Again / Hard / Good / Easy)
La saisie de la confiance (Basse / Moyenne / Haute)
Le traitement des erreurs (mis en code via leeches et cartes à retravailler)
L’identification et le traitement des cartes difficiles, mal formulées ou ambigües
🧪 TEST E05-T01
test_id: "E05-T01"
test_name: "Saisir une évaluation (niveau de réussite)"
type: "Nominal"
description: |
Vérifie que l’utilisateur doit obligatoirement évaluer chaque carte après réponse à l’aide des boutons : Again / Hard / Good / Easy.
steps:

Démarrer une session avec au moins 3 cartes.
Pour la 1ʳᵉ carte, cliquer sur "Afficher la réponse".
Choisir un niveau d’évaluation (ex : Good).
Répéter pour les autres cartes avec d’autres évaluations.
expected_results:
La carte suivante ne s'affiche pas tant qu'aucun score n'est choisi (Again / Hard / Good / Easy).
Les niveaux sélectionnés sont bien affichés (stylés différemment).
À la fin de session, les données sont utilisées pour mise à jour de la carte.
🧪 TEST E05-T02
test_id: "E05-T02"
test_name: "Capturer niveau de confiance (Basse / Moyenne / Haute)"
type: "Nominal / complément UX"
description: |
L’utilisateur peut indiquer à quel point il était sûr de sa réponse. Cette donnée est facultative mais loggée.
steps:

Démarrer une session complète.
Sur une première carte, cliquer sur "Afficher la réponse".
Sous "Ma confiance :", sélectionner "Basse".
Évaluer “Hard”.
Réviser une autre carte avec confiance "Haute" + évaluation "Easy".
expected_results:
La confiance est capturée dans le journal d'activité ou review_log.
Si non renseigné, la variable est null ou “non évaluée”.
Des tableaux de bord futurs peuvent exploiter cette variable.
🧪 TEST E05-T03
test_id: "E05-T03"
test_name: "Afficher une note explicative après une erreur"
type: "Nominal / enrichissement facultatif"
description: |
Sur une carte ratée, l’utilisateur peut saisir une note complémentaire expliquant son erreur ou posant une question pour relecture ultérieure.
steps:

Répondre “Again” à une carte.
Une zone “Ajouter une note” s’affiche (ou via menu).
Saisir une note : “Je confonds avec la définition de diffusion”.
Sauvegarder.
expected_results:
La note est sauvegardée avec la review log.
Re-consultable plus tard dans les suivis d’erreurs.
🧪 TEST E05-T04
test_id: "E05-T04"
test_name: "Cartes échouées plusieurs fois → À retravailler"
type: "Complexe / conditionnelle"
description: |
Vérifie que si une carte est échouée ≥ X fois (ex : 3 fois), le système la marque automatiquement comme “À retravailler”.
steps:

Créer une nouvelle carte.
Répondre “Again” à cette carte 3 fois, dans des sessions espacées.
Aller dans "Cartes à retravailler".
expected_results:
La carte est tagguée automatiquement avec label “à retravailler”.
Elle apparaît dans une vue/section spéciale.
L’utilisateur peut la modifier ou revalider pour en sortir.
🧪 TEST E05-T05
test_id: "E05-T05"
test_name: "Système détecte une carte Leech après N erreurs"
type: "Nominal / système d’erreur"
description: |
Vérifie le comportement automatique du système dès qu’un seuil d’échecs est atteint (par défaut N = 6).
steps:

Réviser une carte au moins 6 fois à intervalles espacés.
Répondre “Again” à chaque fois (échec continu).
Aller dans "Cartes à retravailler" (depuis "Mon engagement").
expected_results:
La carte est marquée "Leech" automatiquement avec le badge "🔴 Leech".
Elle est exclue des sessions normales.
Des suggestions d'amélioration sont affichées : "Simplifiez la question ou la réponse", "Ajoutez un moyen mnémotechnique", "Découpez en plusieurs cartes plus simples", etc.
🧪 TEST E05-T06
test_id: "E05-T06"
test_name: "Reprendre / réactiver une carte Leech"
type: "Nominal / remédiation"
description: |
Une carte identifiée comme “Leech” peut être modifiée manuellement, puis réintroduite dans la base active.
steps:

Accéder à "Cartes à retravailler" (depuis "Mon engagement").
Cliquer sur une carte > "Éditer" pour modifier son contenu.
Cliquer sur "Réintégrer".
expected_results:
Le statut “Leech” disparaît.
La carte revient en statut “Learning”, avec intervalle court.
Elle est visible à nouveau dans une future session.
🧪 TEST E05-T07
test_id: "E05-T07"
test_name: "Revoir uniquement les cartes échouées dans la session"
type: "Nominal / retour immédiat"
description: |
À la fin d’une session, l’utilisateur peut revoir immédiatement la liste des cartes échouées.
steps:

Compléter une session avec au moins 2 erreurs (Again).
Observer l’écran résumé de session.
Cliquer sur "Voir les erreurs (X)".
Observer la liste des cartes échouées qui s'affiche.
expected_results:
La liste des cartes notées "Again" s'affiche sous le bouton.
Cliquer sur "Masquer les erreurs" permet de refermer la liste.
Le bouton "Retour à l'accueil" ramène à l'écran principal.
🧪 TEST E05-T08
test_id: "E05-T08"
test_name: "Cartes avec confiance Basse sur plusieurs sessions = signal d'alerte"
type: "Complexe / analytiques"
description: |
Vérifie que le système (ou une fonction future) peut détecter une carte souvent notée “Hard” ou avec confiance "Basse", sans être échouée formellement.
steps:

Réviser une carte 3 fois, toujours avec évaluation "Hard" ou "Good" + confiance "Basse".
Consulter tableau de bord ou fichier d’export FSRS.
expected_results:
Cette carte est signalée via un indicateur de difficulté subjective élevée.
Message léger dans l’interface : “Cette carte semble fragile - à renforcer ?”.
🧪 TEST E05-T09
test_id: "E05-T09"
test_name: "Note de clarification ajoutée rétroactivement à une carte échouée"
type: "Post-session enrichie"
description: |
Permet à l’utilisateur, après une session, de revenir sur une carte échouée pour ajouter un commentaire ou une note.
steps:

Aller dans l’écran “Historique” ou “Erreurs”.
Sélectionner une carte échouée la veille.
Ajouter une note explicative dans le champ texte.
expected_results:
La note est bien associée à la review correspondante.
Elle s’affiche dans la fiche carte ou intégrée dans le résumé session suivant.

📦 EPIC E06 — Analytics mémoire & performance

Ce module fournit à l’utilisateur des données concrètes sur son apprentissage réel : progression, taux de réussite, évolution de la mémoire (stabilité), probabilité de rappel, performance par sujet et anticipation de la charge future. L’ensemble est basé sur des logs de review et les calculs du modèle FSRS.

🧠 Concepts clés :

Probas de rappel estimées : P = exp(–t/S), par carte (t = temps depuis dernière review, S = stabilité)
Stabilité courante, taux de réussite (rolling average), score de qualité d'une carte
Visualisation : courbes d’oubli, charge prévisionnelle, évolution performance
Agrégation par deck, tag, période
🧪 TEST E06-T01
test_id: "E06-T01"
test_name: "Afficher taux de réussite global sur 7 jours"
type: "Nominal"
description: |
Vérifie que le taux de réussite moyen (nombre de réponses correctes/total) est affiché dans le dashboard général.
steps:

Réviser 10 cartes pendant 3 jours d’affilée, avec différents scores (ex : 6 Good, 2 Easy, 2 Again).
Aller dans "Mon engagement" (depuis l'accueil).
expected_results:
L'écran affiche "📊 Taux de rétention (7j)" avec le pourcentage et le nombre de révisions analysées.
Texte complémentaire ou mini-graphique présent.
🧪 TEST E06-T02
test_id: "E06-T02"
test_name: "Afficher distribution des niveaux de réponse"
type: "Nominal"
description: |
Vérifie qu’une visualisation (graphique ou histogramme) représente la proportion de réponses Again, Hard, Good, Easy sur une période donnée.
steps:

Réviser 20 cartes.
Aller dans "Mon engagement".
expected_results:
L’histogramme montre le nombre par score sélectionné.
Données triées du plus fréquent au moins fréquent ou par catégories.
🧪 TEST E06-T03
test_id: "E06-T03"
test_name: "Voir l’évolution quotidienne des cartes révisées"
type: "Nominal"
description: |
Vérifie que le graphique des révisions quotidiennes est bien généré.
steps:

Réviser des cartes 3 jours différents.
Accéder à "Mon engagement" > section "7 derniers jours".
expected_results:
La courbe affiche (x: jours / y: nombre de cartes).
Tooltip par point ou bar chart par jour.
🧪 TEST E06-T04
test_id: "E06-T04"
test_name: "Afficher la charge future des révisions (review forecast)"
type: "Complexe"
description: |
Vérifie que le système anticipe le nombre de cartes dues pour les prochains jours (basé sur les logs actuels et FSRS).
steps:

Réviser 20 cartes dont les intervalles varient (ex : 1j, 3j, 7j).
Aller dans "Mon engagement" > section "📅 Prévisions".
expected_results:
Tableau avec fichier JSON-like :
Prévisions sur 5 jours : "Aujourd'hui : X cartes", "Demain : X cartes", etc.
Représentation sous forme de bar chart ou heatmap possible.
🧪 TEST E06-T05
test_id: "E06-T05"
test_name: "Afficher la courbe d’oubli d’une carte"
type: "Nominal / par carte"
description: |
Vérifie le tracé de la probabilité de rappel P(t) = exp(–t/S) pour une carte donnée.
steps:

Réviser une carte avec un intervalle de 5 jours, S = 4.
Ouvrir la fiche de la carte (CardDetailScreen).
expected_results:
La courbe représentée montre la décroissance à mesure du temps.
Un point visualise aujourd’hui avec la P réelle estimée.
🧪 TEST E06-T06
test_id: "E06-T06"
test_name: "Voir la stabilité actuelle d’une carte"
type: "FSRS – per-card inspect"
description: |
Permet de vérifier que S (stabilité) est mise à jour après chaque review et bien visible en détail.
steps:

Réviser la même carte plusieurs fois avec des scores positifs.
Consulter les données dans l'écran "Cartes à retravailler" (stabilité, difficulté, intervalle visibles pour chaque carte leech).
expected_results:
La valeur évolue à la hausse (ex : 0.5 → 1.2 → 2.7).
indication : “Cette carte restera en mémoire env. 2.7 jours à 65%”.
🧪 TEST E06-T07
test_id: "E06-T07"
test_name: "Afficher probabilité de rappel par carte"
type: "Analyse mémoire simple"
description: |
Vérifie que le système affiche pour chaque carte un % de probabilité de bon rappel estimé.
steps:

Réviser une dizaine de cartes, espacées dans le temps.
Aller dans "Rechercher des cartes" (depuis "Mon engagement" > "🔍 Rechercher des cartes").
expected_results:
Affichage : “P = 92 %”, “P = 64 %”…
Les cartes proches de P < 70% sont marquées “à surveiller”.
🧪 TEST E06-T08
test_id: "E06-T08"
test_name: "Afficher les statistiques par deck"
type: "Analyse agrégée"
description: |
Vérifie qu’on peut consulter la performance mémoire et d’engagement carte par deck.
steps:

Sélectionner un deck “Maths”.
Consulter les statistiques dans la fiche du deck (DeckDetailScreen) et dans "Mon engagement".
expected_results:
Infos disponibles : nb cartes, % maîtrisées, moyenne probabilité de rappel, moyenne stabilité.
Option pour voir les 5 cartes les mieux (ou moins bien) maîtrisées.
🧪 TEST E06-T09
test_id: "E06-T09"
test_name: "Classer les cartes par robustesse mémoire"
type: "Tri avancé"
description: |
Vérifie que l’utilisateur peut trier toutes ses cartes par stabilité décroissante (ou croissante).
steps:

Aller dans "Rechercher des cartes" et utiliser les filtres.
Sélectionner tri = “stabilité décroissante”.
expected_results:
Les cartes les plus stables (ex : S > 5j) sont affichées en haut.
Un indicateur permet visuellement de distinguer les meilleures / fragiles.
🧪 TEST E06-T10
test_id: "E06-T10"
test_name: "Score de qualité pour une carte"
type: "Meta-analyse carte"
description: |
Vérifie que le système peut classifier qu’une carte est "trop facile", "équilibrée", ou “trop difficile” sur la base de son historique.
steps:

Créer 3 cartes :
Carte A, toujours Easy,
Carte B, Hard + Again fréquents,
Carte C, stable avec quelques variations.
Ouvrir la fiche de chaque carte (CardDetailScreen) et consulter les données dans "Cartes à retravailler".
expected_results:
Carte A reçoit : “Trop facile – pensez à fusionner ?”
Carte B : “Trop difficile – possible Leech 🌪️”
Carte C : “Bonne formulation / stable”
🧪 TEST E06-T11
test_id: "E06-T11"
test_name: "Proposer des recommandations de cartes à renforcer"
type: "Gemmes mémoire / recommandations"
description: |
Vérifie que l’app suggère de revoir certaines cartes sur la base d’une proba de rappel trop basse ou un historique d’erreur.
steps:

Avoir plusieurs cartes avec low P, ou réponses “Hard” consécutives.
Aller dans "Cartes à retravailler" (depuis "Mon engagement" > "🔴 Cartes à retravailler").
expected_results:
Une liste est générée dynamiquement.
Chaque carte comporte un bouton rapide “Revoir maintenant”.

📦 EPIC E07 — Motivation & nudges (gamification responsable)

🧪 TEST E07-T01
test_id: "E07-T01"
test_name: "Démarrer et maintenir un streak de 3 jours consécutifs"
type: "Nominal"
description: |
Vérifie que l’utilisateur reçoit un streak (enchaînement de jours actifs) lorsqu’il complète au moins une révision par jour.
steps:

Réviser au moins 1 carte chaque jour pendant 3 jours.
Observer l'écran d'accueil "Mes Decks" et "Mon engagement".
expected_results:
Le streak "X jours" s'affiche sur l'écran d'accueil et dans "Mon engagement".
L’indicateur continu chaque jour validé.
Une session incomplète (quittée) n’augmente pas le streak.
🧪 TEST E07-T02
test_id: "E07-T02"
test_name: "Perdre un streak après un jour sans activité"
type: "Exception UX"
description: |
Vérifie que si l’utilisateur saute une journée sans révision, le streak est remis à zéro.
steps:

Commencer un streak sur 2 jours.
Ne pas ouvrir l’app le 3e jour.
Revenir le jour d’après.
expected_results:
Le streak repasse à “0 jour”.
Message affiché : “Tu reprendras ta série demain 💪”.
🧪 TEST E07-T03
test_id: "E07-T03"
test_name: "Configurer et atteindre un objectif hebdomadaire"
type: "Nominal"
description: |
Vérifie que l’utilisateur peut définir un objectif personnel (nombre de cartes révisées ou stabilisées) et suivre sa progression chaque jour.
steps:

Aller dans "Paramètres" > section "Objectif hebdomadaire".
Définir l'objectif souhaité (nombre de cartes ou minutes).
Réviser chaque jour pour progresser.
Consulter “Mon engagement”.
expected_results:
Une barre de progression s’incrémente chaque jour.
L’objectif atteint affiche un message : “🎉 Objectif atteint !”.
Peut être réinitialisé chaque semaine.
🧪 TEST E07-T04
test_id: "E07-T04"
test_name: "Recevoir une notification de révision quotidienne à l’heure prévue"
type: "Nominal / Notifications"
description: |
Vérifie que l'application envoie une notification quotidienne à l’heure définie dans les préférences.
steps:

Activer les notifications depuis paramètres.
Renseigner “Heure souhaitée : 9h00”.
Attendre ou simuler l’heure.
expected_results:
Une notification push est reçue à 9h00 : “⏰ Prêt à booster ta mémoire ? 6 cartes t’attendent !”.
Cliquer dessus ouvre l’application directement sur l’écran “Révision”.
🧪 TEST E07-T05
test_id: "E07-T05"
test_name: "Recevoir un message motivationnel après une bonne session"
type: "Nominal"
description: |
Vérifie les messages de renforcement positif affichés après une session efficace (>80% de réussite).
steps:

Démarrer une session.
Répondre à au moins 5 cartes avec majorité “Good” ou “Easy”.
Terminer la session.
expected_results:
Un message s’affiche : “👏 Tu maîtrises bien ces notions !” ou “🌟 Impressionnant : aucune erreur aujourd’hui”.
Alternance de messages pour éviter la répétition.
🧪 TEST E07-T06
test_id: "E07-T06"
test_name: "Reprendre après une interruption : message bienveillant"
type: "Exception UX"
description: |
Vérifie que si l’utilisateur a un jour d’inactivité, un message bienveillant lui propose de revenir sans stress.
steps:

Créer un streak de 4 jours puis s’arrêter 1 jour.
Revenir jour 6.
expected_results:
Message sur page d’accueil : “Tu avais un bon rythme, reprenons doucement 😉”.
Aucun blâme ou point perdu.
Le streak est remis à 1 sans “punition”.
🧪 TEST E07-T07
test_id: "E07-T07"
test_name: "Accéder à l’écran Mon engagement et voir l’historique"
type: "Nominal / visualisation"
description: |
Vérifie que la section “Mon engagement” liste le temps total passé, nombre de cartes révisées, jours actifs, etc.
steps:

Réviser au moins 5 cartes chaque jour pendant 3 jours.
Aller dans “Mon engagement”.
expected_results:
Tableau ou synthèse :
“Temps cumulé : 21 min”
“Cartes revues : 38”
“Jours actifs sur 7 : 3”
Graphique type heatmap ou histogramme inclus.
🧪 TEST E07-T08
test_id: "E07-T08"
test_name: "Réussir un challenge hebdomadaire motivant"
type: "Nominal"
description: |
Vérifie qu’un défi type “Faire 3 jours d’affilée” ou “Revoir 50 cartes” est bien proposé et déclenche un retour motivant.
steps:

Aller dans "Mon engagement" > "Voir les défis".
Dans "Défis disponibles", cliquer sur "Activer ce défi" pour le challenge souhaité.
Compléter ce challenge.
expected_results:
Une notification s'affiche ou un badge : “🔥 Challenge relevé !”.
Accompagné d’un message qui invite à enchaîner le suivant.
🧪 TEST E07-T09
test_id: "E07-T09"
test_name: "Configurer jour(s) de repos hebdomadaire"
type: "Préférences"
description: |
Vérifie qu’un utilisateur peut configurer des jours durant lesquels aucune session n’est proposée automatiquement.
steps:

Aller dans "Paramètres" > section "Jours actifs".
Désactiver "Sam" et "Dim".
Attendre un week-end ou simuler la date.
expected_results:
L’application ne déclenche pas de session planifiée ou due.
À relancer la semaine suivante, les cartes sont bien classées comme dues lundi.

📦 EPIC E08 — Import / Export de données

Cet EPIC valide les fonctions critiques de productivité et portabilité de l’application. Elle permet à l’utilisateur d’importer une base de cartes via un fichier .CSV structuré, d’exporter ses cartes, stats ou historiques (pour sauvegarde, usage avancé, analyse, recherche...), et d’assurer une tolérance aux erreurs sur les fichiers d’importation.

🎯 Objectifs :

Import : robustesse, validation ligne à ligne, mapping dynamique, limitation de volume
Export : structure complète, format exploitable, cohérence des données
Résilience : test de fichiers partiellement corrompus, colonnes manquantes, encodages inhabituels
🧪 TEST E08-T01
test_id: "E08-T01"
test_name: "Exporter toutes les cartes d’un deck au format CSV"
type: "Nominal"
description: |
Vérifie que l’utilisateur peut exporter l’ensemble des cartes d’un deck dans un fichier CSV bien formé.
steps:

Créer un deck “Physique” avec 4 cartes (texte, tags, sens recto/verso).
Depuis la fiche du deck "Physique", aller dans "Options du deck" > "Exporter (CSV)".
expected_results:
Un fichier est généré et téléchargeable.
Colonnes standard incluses : question, réponse, tags, deck, section, sens, statut, created_at.
Fichier encodé en UTF-8, séparateur standard (virgule ou point-virgule).
🧪 TEST E08-T02
test_id: "E08-T02"
test_name: "Exporter le journal de review (Review Log)"
type: "Nominal / données mémoire"
description: |
Vérifie que l’utilisateur peut exporter l’historique détaillé de ses révisions.
steps:

Réviser 6 cartes.
Aller dans "Paramètres" > "Sauvegarder mes données" > "📤 Exporter (JSON/CSV)" > choisir "Logs de révision (CSV)".
expected_results:
Fichier CSV généré avec lignes = 1 review / carte.
Colonnes visibles : carte_ID, ts_reviewed, réponse choisie, confiance, stabilité avant/après, proba de rappel, etc.
Champs complets même si certaines variables sont nulles.
🧪 TEST E08-T03
test_id: "E08-T03"
test_name: "Exporter l’intégralité des données utilisateur"
type: "Export global (sauvegarde JSON)"
description: |
Vérifie que l’utilisateur peut exporter toutes ses données en un seul fichier zippé : cartes, decks, sessions, journal, préférences, tags.
steps:

Créer 2 decks + 6 cartes + 1 session review.
Aller dans "Paramètres" > "Sauvegarder mes données" > "💾 Créer une sauvegarde complète".
expected_results:
Un fichier .zip est généré.
Contient :
JSON : decks.json, cards.json, sessions.json, userPrefs.json
CSV : reviews.csv
Aucune perte de donnée (relations deck ↔ cartes maintenues).
🧪 TEST E08-T04
test_id: "E08-T04"
test_name: "Importer un fichier CSV bien formé (template fourni)"
type: "Import nominal"
description: |
Vérifie que le système est capable d’ajouter de nouvelles cartes via un import conforme, avec colonnes : question, réponse, tags, deck, section, sens.
steps:

Télécharger le modèle d’import fourni par l’app.
Remplir un fichier avec 5 cartes (complets).
Depuis la fiche du deck, aller dans "Options du deck" > "Importer (CSV)".
Coller le contenu CSV.
expected_results:
5 nouvelles cartes sont visibles dans le bon deck / section.
Les tags sont bien reconnus.
La direction est correctement appliquée (recto/verso/both).
🧪 TEST E08-T05
test_id: "E08-T05"
test_name: "Importer un fichier CSV avec erreurs partielles"
type: "Import + tolérance aux erreurs"
description: |
Vérifie que le système traite partiellement un fichier si certaines lignes sont incorrectes (question vide, deck inconnu, colonne en trop).
steps:

Créer un fichier :
Ligne 1 : carte valide
Ligne 2 : deck inexistant
Ligne 3 : réponse vide
Ligne 4 : colonne “chapitre” non attendue
Importer le fichier.
expected_results:
Ligne 1 est importée normalement.
Les autres sont rejetées avec erreur explicite ligne N.
Message global : “1 ligne importée avec succès / 3 rejetées”.
🧪 TEST E08-T06
test_id: "E08-T06"
test_name: "Limiter un import à 200 cartes (MVP)"
type: "Import avec limite structurelle"
description: |
Vérifie qu’un fichier avec >200 lignes n’est pas autorisé à l’importation et que l'utilisateur est guidé pour fractionner son fichier.
steps:

Préparer un fichier CSV avec 250 cartes.
Aller dans "Options du deck" > "Importer (CSV)".
Coller le contenu CSV et cliquer sur "Importer".
expected_results:
Alerte : "Le fichier contient X cartes, ce qui dépasse la limite de 200 cartes par import."
Suggestion : "Importez les 200 premières lignes, puis les suivantes dans un deuxième import."
🧪 TEST E08-T07
test_id: "E08-T07"
test_name: "Import d’un fichier avec encodage non UTF-8"
type: "Exception / encodage mauvais"
description: |
Vérifie que l’import refuse les fichiers non-valides (ex : Excel codé en ANSI / ISO).
steps:

Exporter un CSV depuis Excel (sans UTF-8).
Mettre quelques cartes simples.
Tenter l’import.
expected_results:
Message “Format invalide : veuillez utiliser un fichier .csv encodé en UTF-8.”
Aucun enregistrement inséré.
Suggestion de re-télécharger le modèle.
🧪 TEST E08-T08
test_id: "E08-T08"
test_name: "Mapping manuel des colonnes si en-têtes non standards"
type: "UX tolérante import"
description: |
Vérifie que l’utilisateur peut assigner manuellement les colonnes du fichier aux champs de la carte en cas d’entête non standard.
steps:

Créer un fichier CSV avec colonnes :
“questionnaire” → question
“réponse_texte” → réponse
“groupe” → deck
Importer le fichier.
Confirmer le mapping.
expected_results:
Un écran permet de mapper manuellement : “Colonne = champ (dropdown)”.
Si mapping correct, cartes importées normalement.
🧪 TEST E08-T09
test_id: "E08-T09"
test_name: "Télécharger et ouvrir le fichier modèle CSV"
type: "Productivité utilisateur"
description: |
Vérifie que l’utilisateur peut télécharger facilement le modèle CSV structuré pour faciliter ses imports.
steps:

Aller dans l'écran "Importer des Cartes (CSV)".
Cliquer sur "Charger un exemple".
Ouvrir dans Numbers, Excel, Google Sheets.
expected_results:
Le fichier s’ouvre sans bug (encodage UTF-8 parfait).
Contient lignes d’exemple fonctionnelles.
Colonnes standard conformes aux besoins.

📦 EPIC E09 — Stockage local & fonctionnement hors ligne

Cet EPIC est fondamental pour la promesse ”local-first” du MVP. Il garantit que toutes les fonctions critiques restent opérationnelles offline : création, révision, sauvegarde, redémarrage après crash sans perdre de données, navigation sans internet. Il prépare également l’architecture à une future synchronisation (EPIC non MVP).

🎯 Objectifs test :

L’utilisateur peut tout faire sans connexion : créer, modifier, réviser, exporter.
Tolérance aux crashs : redémarrage fluide avec données persistantes.
Fonctionnement local non dégradé par absences réseau ou redémarrages inopinés.
Vérification du stockage de toutes données critiques en base locale.
🧪 TEST E09-T01
test_id: "E09-T01"
test_name: "Créer un deck et des cartes en mode hors ligne"
type: "Nominal / offline"
description: |
Vérifie que l’utilisateur peut entièrement créer un deck, une section et des cartes alors que l’app est hors ligne.
steps:

Activer le mode avion du téléphone.
Lancer l’application.
Créer un nouveau deck : “Test offline”.
Ajouter une section “Offline 1”.
Ajouter 2 cartes avec texte simple.
expected_results:
Aucune erreur liée au réseau.
Les données sont immédiatement visibles et persistées localement.
En désactivant le mode avion, les decks/carte existent toujours.
🧪 TEST E09-T02
test_id: "E09-T02"
test_name: "Réviser une session complète en mode hors ligne"
type: "Nominal / session offline"
description: |
Vérifie la capacité à exécuter une session de test sans réseau, avec enregistrement des résultats.
steps:

Créer des cartes si besoin (avant ou pendant offline).
Couper le réseau ou activer le mode avion.
Lancer une session de révision.
Répondre à 4 cartes.
Fermer et rouvrir l’app (toujours offline).
Reprendre l’activité.
expected_results:
La session fonctionne normalement.
Les réponses sont persistées (dans le résumé ou l’historique).
Aucun écran d'erreur réseau.
🧪 TEST E09-T03
test_id: "E09-T03"
test_name: "Redémarrage après crash = persistance de session"
type: "Crash / Résilience structurelle"
description: |
Vérifie que si une session est interrompue brutalement, l’utilisateur récupère son point de reprise exact au redémarrage.
steps:

Lancer une session avec au moins 6 cartes.
Après 3 cartes, forcer un arrêt de l’application :
soit via debug (kill process), soit fermeture app par OS.
Rouvrir l’application.
expected_results:
Message « Reprendre votre session incomplète ? » s’affiche.
Si oui → session reprend sur la 4e carte.
Les logs précédents sont conservés correctement.
🧪 TEST E09-T04
test_id: "E09-T04"
test_name: "Effectuer un export CSV offline complet"
type: "Nominal Export / offline"
description: |
Vérifie que l’utilisateur peut effectuer un export complet des données (cartes / log) même si le téléphone est hors ligne.
steps:

Couper internet.
Aller dans "Paramètres" > "Sauvegarder mes données".
Utiliser "📤 Exporter (JSON/CSV)" ou "💾 Créer une sauvegarde complète".
expected_results:
Fichier généré localement.
Téléchargement autorisé dans le répertoire système Téléchargements / Files.
Aucun appel bloquant ou dépendant d’un serveur.
🧪 TEST E09-T05
test_id: "E09-T05"
test_name: "Rechercher une carte alors que l’utilisateur est hors ligne"
type: "Offline UX / Search"
description: |
Vérifie que la fonctionnalité de recherche multicritère fonctionne 100 % localement et qu’aucune dépendance réseau n’est requise.
steps:

Couper la connexion.
Aller dans la recherche.
Saisir un mot-clé présent dans une carte (préalablement créée offline ou online).
Appliquer un filtre par tag.
expected_results:
Les résultats s’affichent sans délai ni message réseau.
Les filtres sont bien exécutés localement.
🧪 TEST E09-T06
test_id: "E09-T06"
test_name: "Sauvegarde manuelle locale (JSON/CSV)"
type: "Sauvegarde"
description: |
Permet à l’utilisateur d’effectuer une sauvegarde complète manuelle sans réseau : JSON + CSV.
steps:

Couper la connexion.
Aller dans "Paramètres" > "Sauvegarder mes données" > "💾 Créer une sauvegarde complète".
expected_results:
Un fichier local .zip se crée en quelques secondes.
Celui-ci contient tous les objets de l’app (cartes, decks, reviews).
Vérifiable ensuite dans un outil externe (Excel, éditeur JSON).
🧪 TEST E09-T07
test_id: "E09-T07"
test_name: "Assurer la persistance totale des données après redémarrage du téléphone"
type: "Résilience device-wide"
description: |
Test de persistance des données critiques entre redémarrages physiques du téléphone.
steps:

Créer 5 cartes.
Réviser 3 d’entre elles.
Éteindre puis rallumer le téléphone (hard reboot).
Rouvrir l’application.
expected_results:
Les données sont intégralement restaurées.
Le dashboard montre les 3 cartes passées comme révisées.
Aucun message "reconnexion en cours" n’apparaît.
🧪 TEST E09-T08
test_id: "E09-T08"
test_name: "Préparer les cartes pour synchronisation future (UUID + timestamps)"
type: "Pré-technique / architecture"
description: |
Vérifie la présence de champs préparatoires à un futur modèle cloud : ID stables, created_at, updated_at, flags de sync.
steps:

Créer une carte.
Exporter le fichier JSON local.
Ouvrir et analyser la structure.
expected_results:
La carte possède : id (UUID), created_at, updated_at.
Un champ optionnel : is_synced: false est présent par défaut.

🧪 TEST E10-T01
test_id: "E10-T01"
test_name: "Définir un quota maximum de cartes revues par jour"
type: "Nominal / scheduler preferences"
description: |
Vérifie que l’utilisateur peut fixer une limite maximale de cartes à revoir (dûes) par jour, et que cette limite est respectée lors de la génération des sessions.
steps:

Aller dans "Paramètres" > section "Révisions quotidiennes".
Définir le nombre maximum de cartes à réviser par jour = 7.
Avoir un deck contenant 25 cartes dues.
Lancer une session complète.
expected_results:
La session propose exactement 7 cartes.
À la tentative suivante, message “Vous avez atteint votre quota pour aujourd’hui”.
🧪 TEST E10-T02
test_id: "E10-T02"
test_name: "Définir un quota maximum de cartes nouvelles / jour"
type: "Nominal / scheduler preferences"
description: |
Vérifie que l’utilisateur peut limiter le nombre de cartes “nouvelles” introduites par jour.
steps:

Depuis "Paramètres" > section "Nouvelles cartes", fixer le maximum = 3.
Créer 10 cartes nouvelles dans un deck.
Lancer une session complète.
expected_results:
Seulement 3 nouvelles cartes apparaissent.
Les autres restent dans l'état “New”.
Une estimation "Prochaines nouvelles demain" est affichée.
🧪 TEST E10-T03
test_id: "E10-T03"
test_name: "Ne pas proposer de session un jour de repos"
type: "Complexe / planning personnalisé"
description: |
Vérifie que si l’utilisateur choisit certains jours sans révision (ex : samedi), aucune session n’est proposée.
steps:

Aller dans "Paramètres" > section "Jours actifs".
Décocher "Sam".
Attendre / simuler un samedi.
Tenter de réviser.
expected_results:
Message affiché : “Jour de repos défini : aucune session prévue aujourd’hui”.
Les cartes dues sont déplacées à dimanche ou lundi.
🧪 TEST E10-T04
test_id: "E10-T04"
test_name: "Configurer le mode de test : recto/verso global via Paramètres"
type: "Test direction / UX"
description: |
Vérifie que l’utilisateur peut indiquer globalement s’il veut être testé seulement dans un sens (Q→R) ou dans les 2 sens (Q↔R).
steps:

Aller dans "Paramètres" > section "Mode recto/verso".
Activer le mode "Tester chaque carte dans les deux sens (Q→R et R→Q)".
Créer une carte A.
Lancer plusieurs sessions.
expected_results:
La même carte A est testée deux fois : une fois Q→R, une fois R→Q.
L’ordre des sens est géré dynamiquement dans le scheduler.
🧪 TEST E10-T05
test_id: "E10-T05"
test_name: "Modifier le mode de session par défaut (complète vs rapide)"
type: "Nominal / ergonomie"
description: |
Vérifie que si l’utilisateur choisit un mode préférentiel de session (ex : rapide 10 min), ce choix est utilisé par défaut.
steps:

Aller dans "Paramètres" > section "Mode de session par défaut".
Sélectionner "Session timeboxée" et définir le temps à 10 minutes.
Depuis l'écran d'accueil, cliquer sur "Lancer une Session".
expected_results:
Une session timeboxée de 10 minutes démarre sans reposer la question du type.
Paramètre modifiable à tout moment.
🧪 TEST E10-T06
test_id: "E10-T06"
test_name: "Activer / désactiver les notifications quotidiennes de rappel"
type: "Nominal / système"
description: |
Vérifie qu’un utilisateur peut activer ou désactiver facilement les notifications quotidiennes de rappel.
steps:

Aller dans "Paramètres" > section "Notifications".
Activer "Cartes à revoir" et/ou "Rappel d'inactivité".
Attendre (ou simuler) l’heure.
expected_results:
Une notification push est reçue à l’heure indiquée, avec un message utile.
Une fois désactivée, plus aucun rappel n’est reçu.
🧪 TEST E10-T07
test_id: "E10-T07"
test_name: "Désactiver partiellement les notifications et recevoir uniquement les alertes due cards"
type: "Paramétrage avancé / UX"
description: |
Vérifie que les notifications peuvent être personnalisées : uniquement “cartes dues”, pas “motivation”.
steps:

Dans "Paramètres" > "Notifications", désactiver "Résumé hebdomadaire" et "Rappel d'inactivité" mais garder "Cartes à revoir" activé.
Simuler une journée avec 10 cartes dues.
expected_results:
Notification uniquement si des cartes sont dues.
Aucun rappel motivationnel n’est envoyé ce jour-là.
🧪 TEST E10-T08
test_id: "E10-T08"
test_name: "Changer les préférences puis relancer immédiatement une session : mise à jour immédiate"
type: "Comportement réactif"
description: |
Vérifie que toute modification dans les préférences influence immédiatement le comportement de l’application.
steps:

Mettre max cartes/jour à 5.
Lancer une session : 5 cartes proposées.
Modifier le quota à 2.
Relancer une session immédiatement.
expected_results:
2 cartes seulement sont proposées.
Aucune latence, le nouveau paramètre est actif immédiatement.
🧪 TEST E10-T09
test_id: "E10-T09"
test_name: "Thème sombre / clair activé via préférences système"
type: "Thème + Accessibilité"
description: |
Vérifie que le thème de l'application peut se synchroniser sur la préférence système iOS / Android (dark mode).
steps:

Activer le mode sombre du téléphone.
Lancer l’application.
Aller dans "Paramètres" > section "Thème".
expected_results:
L’UI de l’application s’adapte automatiquement.
Options disponibles : "Clair", "Sombre", "Auto" (suit le système).

🧪 E2E-T001
test_name: Revoir une carte difficile plusieurs fois → progression mémoire
impliqué_EPICs: E03, E04, E05, E06
type: Parcours mémoire / Progression FSRS
description: |
Vérifie qu'une carte difficile, révisée sur plusieurs jours avec des résultats variés, évolue correctement en stabilité, difficulté et intervalle.
steps:

Créer une carte “Définition mitochondrie”.
Première session : répondre "Again".
Deuxième session (J+2) : répondre "Hard".
Troisième session (J+5) : répondre "Good".
Ouvrir les données FSRS et dashboard.
expected_results:
Stability évolue : ~0.3 → 0.6+.
L’intervalle croît progressivement.
La carte n'est pas considérée leech.
Tableau “Cartes fragiles” ne l’inclut plus après session 3.
──────────────────────────────────────────────

🧪 E2E-T002
test_name: Créer un deck → importer CSV → enrichir cartes à la main
impliqué_EPICs: E01, E02, E08
type: Workflow données mixtes
description: |
Simule le cas réel où un utilisateur importe des cartes brutes puis les complète manuellement (image, sens, tags).
steps:

Créer un deck "Biologie".
Importer un fichier CSV (6 cartes, texte brut).
Ouvrir la 1re carte : ajouter image + tag “important”.
Changer la direction : "Test recto" → "Test les deux".
Ouvrir une 2e carte et noter “à retravailler”.
expected_results:
Les 6 cartes sont listées.
Les enrichissements sont sauvegardés.
La session suivante les propose avec les bons paramètres.
──────────────────────────────────────────────

🧪 E2E-T003
test_name: Apprendre 5 nouvelles cartes avec direction double → réactivation
impliqué_EPICs: E02, E03, E04, E10
type: Test bidirectionnel / scheduler
description: |
Vérifie que deux directions de révision sont planifiées indépendamment l’une de l’autre sur les 5 cartes.
steps:

Créer 5 cartes avec la direction "Test les deux".
Les réviser une première fois → cliquer "Good" à chaque sens.
Attendre 3 jours.
Relancer une session.
expected_results:
Chaque sens est considéré indépendamment.
Certaines cartes reviennent dans un seul sens.
Les données de révision sont séparées.
──────────────────────────────────────────────

🧪 E2E-T004
test_name: Mode hors ligne complet : création + sessions
impliqué_EPICs: E02, E03, E09
type: Résilience offline
description: |
Assure la possibilité de travailler entièrement sans réseau.
steps:

Activer le mode avion.
Créer un nouveau deck “Offline test”.
Ajouter 3 cartes.
Réviser 2 cartes.
Fermer puis relancer l’app.
expected_results:
Données conservées.
Cartes identifiées comme “révisées aujourd’hui”.
Aucune erreur réseau rencontrée.
──────────────────────────────────────────────

🧪 E2E-T005
test_name: Réviser plusieurs fois une carte « floue » à faible confiance
impliqué_EPICs: E05, E06
type: Analyse mémoire subjective
description: |
Teste les effets de réponses “Hard” + "Basse" (confiance) répétées sur une carte non échouée.
steps:

Réviser 1 carte 3 fois :
Jour 1 → “Hard” + "Basse" (confiance)
Jour 2 → idem
Jour 4 → "Good" + "Basse" (confiance)
Aller dans "Cartes à retravailler" (depuis "Mon engagement").
expected_results:
La carte est suggérée comme “à surveiller”.
La stabilité progresse peu.
Une alerte “Cette carte est mal maîtrisée” s’affiche.
──────────────────────────────────────────────

🧪 E2E-T006
test_name: Changer quota max/jour → impact immédiat
impliqué_EPICs: E04, E10
type: Planning dynamique
description: |
Valide que le changement de quotas journaliers (max revues) est immédiatement pris en compte.
steps:

Paramétrer quota journalier = 6 cartes.
Lancer une session → vérifier 6 cartes revues.
Passer à 2 cartes / jour.
Relancer une session.
expected_results:
La seconde session limite bien à 2 cartes.
Le changement est immédiat sans redémarrage requis.
──────────────────────────────────────────────

🧪 E2E-T007
test_name: Atteindre un objectif, un streak et un challenge
impliqué_EPICs: E07
type: Synergie gamification
description: |
Vérifie que toutes les mécaniques motivationnelles fonctionnent en parallèle : objectifs, streaks et challenges.
steps:

Définir un objectif "50 cartes/semaine".
Activer défi “3 jours d’affilée”.
Réviser 3 jours avec 20 cartes/jour.
Atteindre les seuils.
expected_results:
Message combiné "🔥 Challenge + Streak + Objectif atteints".
Stats mises à jour dans un seul écran de synthèse.
──────────────────────────────────────────────

🧪 E2E-T008
test_name: Échouer une carte → la corriger → la revoir corrigée
impliqué_EPICs: E03, E05, E02
type: Correction post-échec
description: |
Vérifie le lien entre erreur → correction → reprogrammation correcte de la carte.
steps:

Réviser la carte "Effet Tyndall" → échouer ("Again").
Depuis la fiche du deck, cliquer sur "Éditer" sur la carte échouée.
Modifier la carte : corriger la réponse.
Cliquer sur "Mettre à Jour".
expected_results:
La carte revient rapidement dans le scheduler (intervalle court).
La version modifiée s’affiche correctement.
Les données préalables sont conservées (log de première erreur).
──────────────────────────────────────────────

🧪 E2E-T009
test_name: Gérer un leech + désactiver les notifications + poursuivre session
impliqué_EPICs: E05, E07, E10
type: Session silencieuse post-erreur
description: |
Tester une session sans interruption malgré leech + configuration silencieuse des notifications.
steps:

Échouer une carte 6 fois → détecter leech.
Aller dans "Paramètres" > "Notifications" → désactiver "Rappel d'inactivité".
Lancer une session suivante.
expected_results:
Leech identifié, exclu automatiquement.
Notifications absentes.
Session fluide, aucune interruption contextuelle.
──────────────────────────────────────────────

🧪 E2E-T010
test_name: Réviser par section d’un deck multithématique
impliqué_EPICs: E01, E03
type: Session ciblée
description: |
Vérifie que l’on peut filtrer la révision sur une section (chapitre) donnée, sans impacter les autres.
steps:

Créer un deck “Science” avec 3 sections : “Intro”, “Avancé”, “Exemples”.
Chaque section = 2 cartes.
Cibler une session uniquement sur “Avancé”.
expected_results:
Seules les cartes d’“Avancé” sont proposées.
🧪 E2E-T011
test_name: Reprendre une session interrompue après redémarrage du téléphone
test_id: E2E-T011
impliqué_EPICs: E03, E09
type: Résilience à crash appareil
description: |
Vérifie que le système sauvegarde automatiquement la session en mémoire locale (offline, persistent) et la restaure après redémarrage du device.
steps:

Démarrer une session complète avec 6 cartes.
Répondre à 2 cartes.
Redémarrer brutalement le téléphone.
Relancer l’application.
expected_results:
Un message “Session incomplète détectée – Voulez-vous la reprendre ?” s’affiche.
La session reprend à la 3ᵉ carte.
Les premières réponses sont conservées.
──────────────────────────────────────────────

🧪 E2E-T012
test_name: Réviser un deck > consulter analytique > explorer review forecast
test_id: E2E-T012
impliqué_EPICs: E03, E06
type: Révision + suivi mémoire
description: |
Vérifie que la progression via révision est reflétée instantanément dans le tableau de bord et la courbe de charge future.
steps:

Réviser 10 cartes aujourd’hui.
Aller dans les statistiques du deck.
Afficher la “Courbe d’oubli” et le “Review forecast”.
expected_results:
Les nouvelles dates de révision (J+1, J+3…) apparaissent.
Les courbes montrent la poussée de charge future.
Les mêmes cartes ont changé de stabilité.
──────────────────────────────────────────────

🧪 E2E-T013
test_name: Passer une carte trop difficile > modifier son sens > revoir plus tard
test_id: E2E-T013
impliqué_EPICs: E03, E02, E04
type: Révision problématique + adaptation de carte
description: |
Vérifie qu’un utilisateur peut ajuster une carte difficile (sens Recto ←→ Verso) et que cela modifie son comportement à la prochaine session.
steps:

Réviser la carte “Effet Doppler” → répondre “Again”.
Cliquer sur "Passer" puis aller modifier la carte → changer la direction en "Test verso".
Attendre 1 jour.
Relancer une session.
expected_results:
La carte est reprogrammée dans le sens modifié.
L’évaluation précédente est conservée.
Aucun doublon dans les deux sens n’est généré à tort.
──────────────────────────────────────────────

🧪 E2E-T014
test_name: Couper le réseau > importer un CSV localement > visualiser les erreurs
test_id: E2E-T014
impliqué_EPICs: E08, E09
type: Import offline + error feedback
description: |
Vérifie que l’utilisateur peut importer des données en mode hors-ligne, et que le parseur gère les erreurs locales sans dépendances cloud.
steps:

Activer le mode avion.
Tenter d’importer un fichier .csv mal formé (colonne manquante).
Visualiser le log dans “Prévisualisation”.
expected_results:
Erreurs ligne à ligne affichées localement.
Aucun appel à un serveur n’est fait.
L’utilisateur peut corriger localement et re-tenter l’opération.
──────────────────────────────────────────────

🧪 E2E-T015
test_name: Créer 2 decks > marquer l’un comme préféré > suivre sa progression
test_id: E2E-T015
impliqué_EPICs: E01, E06, E10
type: Personnalisation / suivi ciblé
description: |
Vérifie que l’utilisateur peut focaliser son apprentissage sur un deck spécifique et suivre sa courbe d'évolution individuelle.
steps:

Créer deux decks “Bio” et “Histoire”.
Marquer “Bio” comme “prioritaire”.
Réviser ce deck pendant 3 jours.
Consulter son tableau de bord.
expected_results:
Un onglet “Deck prioritaire” est visible (et sélectionné par défaut).
Les analytics, streaks, charge due sont filtrées dessus.
──────────────────────────────────────────────

🧪 E2E-T016
test_name: Augmenter brutalement le quota journalier > session recalculée
test_id: E2E-T016
impliqué_EPICs: E04, E10
type: Scheduler dynamique
description: |
Vérifie que les changements de préférence impactent immédiatement le nombre de cartes proposées.
steps:

Fixer une limite journalière = 5.
Réviser 5 cartes → attendre demain.
Changer quota = 15.
Aller sur session demain.
expected_results:
Le scheduler propose jusqu'à 15 cartes (incluant priorités anciennes).
Aucun doublon ni old card ré-apparue.
──────────────────────────────────────────────

🧪 E2E-T017
test_name: Suivi d'une carte cloze avec stabilité mémoire croissante
test_id: E2E-T017
impliqué_EPICs: E02, E03, E04, E06
type: Cloze test / mémoire longue durée
description: |
Teste une carte en mode texte à trous cloze (si activé), et son suivi via stabilité sur 7-10 jours.
steps:

Créer une carte cloze (1 trou minimum).
La réviser une 1ʳᵉ fois : Good.
La revoir après 3 jours → Easy.
Aller dans “Stats carte”.
expected_results:
Stabilité >= 3 augmente → 7.
Recommandation “🔥 forte stabilité”.
Prochaine due_date éloignée.
──────────────────────────────────────────────

🧪 E2E-T018
test_name: Comparer 2 cartes avec historique très différent
test_id: E2E-T018
impliqué_EPICs: E04, E06
type: FSRS analytics
description: |
Vérifie que les cartes avec historique excellent vs médiocre ont des stabilités, P(recall) et score de qualité bien différenciés.
steps:

Carte A : 3x Easy.
Carte B : 2 Again + 1 Hard + 1 Good.
Consulter "courbe d’oubli" et qualité.
expected_results:
Carte A : S > 10 / qualité = “trop facile”.
Carte B : S < 4 / qualité = “instable” ou “leech possible”.
──────────────────────────────────────────────

🧪 E2E-T019
test_name: Réviser > annoter > exporter logs avec commentaires inclus
test_id: E2E-T019
impliqué_EPICs: E03, E05, E08
type: Journal personnalisé
description: |
Vérifie que les annotations durant ou après une carte apparaissent dans le fichier d’export.
steps:

Réviser une carte.
Échouer → ajouter une note "cf cours p.12".
Aller dans exports > logs.
expected_results:
Le fichier CSV contient une colonne "note utilisateur".
Elle inclut “cf cours p.12” à la bonne carte.
──────────────────────────────────────────────

🧪 E2E-T020
test_name: Perdre un streak → relancer streak alternatif
test_id: E2E-T020
impliqué_EPICs: E07
type: UX tolérante
description: |
Vérifie que l’app propose une relance saine après interruption de streak.
steps:

Réviser 4 jours → streak = 4.
Stopper 1 jour.
Relancer app jour 6.
expected_results:
Message : “Ta série est interrompue, mais recommence à zéro dès maintenant 🙌”.
Recompteur streak = 1 jour.
──────────────────────────────────────────────

🧪 E2E-T021
test_name: Réviser offline + attendre + syncroniser ensuite
test_id: E2E-T021
impliqué_EPICs: E03, E09, (E11 futur sync)
type: Offline > online sync-ready
description: |
Vérifie que les révisions faites sans connexion sont bien conservées et intégrables si la sync est activée plus tard.
steps:

Réviser 10 cartes en mode avion.
Conserver l’état (logs, stats).
Activer internet.
expected_results:
Toutes révisions sauvegardées.
Statistiques mises à jour correctes.
Aucune perte de données.

🧪 E2E-T022
test_name: Éditer une carte échouée > marquer comme “Reformulée” pour tracking
test_id: E2E-T022
impliqué_EPICs: E02, E03, E05
type: Correction post-erreur
description: |
Vérifie qu’un utilisateur peut modifier une carte suite à des échecs et indiquer que la carte a été réécrite volontairement pour réinitialiser son suivi.
steps:

Réviser une carte 3 fois et échouer (“Again”).
Aller dans "Cartes à retravailler" > cliquer sur "Éditer" sur la carte.
Ajouter une étoile ou changer formulation > valider.
Cocher “Marquer comme carte reformulée”.
expected_results:
La carte repasse au statut “Learning”.
Le log conserve trace de l’ancienne version.
La nouvelle version synchronise avec le scheduler avec un intervalle court.
───────────────

🧪 E2E-T023
test_name: Changer la langue de l’interface et vérifier adaptation globale
test_id: E2E-T023
impliqué_EPICs: E10, (I18N support implicit)
type: Internationalisation
description: |
Vérifie que l’interface de l’application peut être traduite (si cette fonctionnalité est activée), et que les libellés critiques s’adaptent.
steps:

Aller dans "Paramètres" (l'application n'a pas de sélecteur de langue actuellement).
Note : ce test nécessite l'implémentation d'un support i18n.
Naviguer dans l’application (Tableau de bord, Révision, Sessions).
expected_results:
Tous les textes UI majeurs sont traduits (labels, messages, boutons).
Le contenu utilisateur (cartes, réponses) reste inchangé.
Le format de date et heure s’adapte également.
───────────────

🧪 E2E-T024
test_name: Analyser comportements de révision multi-tags
test_id: E2E-T024
impliqué_EPICs: E01, E06
type: Statistiques par tag
description: |
Vérifie que les filtres d’analyse mémoire / progression par tag permettent de différencier des zones thématiques.
steps:

Créer 6 cartes taguées “anatomie”, 4 taguées “physio”.
Réviser tout aléatoirement.
Aller dans "Mon engagement" et dans "Rechercher des cartes" pour filtrer par tags.
expected_results:
Taux de réussite par tag est correctement calculé.
Présentation : “Anatomie : 86% / Physio : 70%”.
Tris et comparaisons disponibles.
───────────────

🧪 E2E-T025
test_name: Tirer profit d’un challenge pendant session rapide
test_id: E2E-T025
impliqué_EPICs: E03, E07
type: Challenge accéléré
description: |
Vérifie que les challenges doivent pouvoir être remplis par des sessions rapides timeboxées.
steps:

Lancer un challenge : “20 cartes en 24h”.
Faire 3 sessions rapides de 10min chacune (6 cartes × 3).
Vérifier progression challenge.
expected_results:
Total cartes cumulées.
Affichage instantané : “💪 18/20, continue comme ça !”.
Déblocage de badge une fois challenge rempli.
───────────────

🧪 E2E-T026
test_name: Révision planifiée un jour off : non-déclenchement
test_id: E2E-T026
impliqué_EPICs: E04, E10
type: Scheduler > respect des jours inactifs
description: |
Vérifie que si un jour est défini comme "jour off", le système n’envoie pas de notif ni ne rend les cartes “due”.
steps:

Dans "Paramètres" > "Jours actifs", décocher "Dim".
Attendre un dimanche (simuler si besoin).
Lancer l’application.
expected_results:
Message : “🎈 Aujourd’hui est un jour de repos configuré.”
Zero carte est marquée due ce jour.
La forecast de charge décale naturellement.
───────────────

🧪 E2E-T027
test_name: Prévision de charge supérieure au quota journalier
test_id: E2E-T027
impliqué_EPICs: E04, E06, E10
type: Prévision vs contrainte utilisateur
description: |
Vérifie que lorsqu’il y a > quota de cartes dues, le système avertit qu’il y aura un report des révisions.
steps:

Mettre un quota “Max/jour = 10”.
Avoir 25 cartes dues dans le scheduler.
Aller dans “Prévision” ou tenter une session.
expected_results:
Message explicite : “📌 10 cartes proposées aujourd’hui / 15 reportées demain”.
La planification à J+1 est ajustée.
───────────────

🧪 E2E-T028
test_name: Revoir une erreur, modifier la carte, la marquer “résolue”
test_id: E2E-T028
impliqué_EPICs: E03, E05, E02
type: Itération post-échec UX
description: |
Vérifie que les erreurs peuvent être corrigées, annotées et archivées comme traitées par l’utilisateur.
steps:

Rater une carte → sur l'écran "Session terminée !", cliquer sur "Voir les erreurs (X)".
Ouvrir la fiche → modifier formulation / titre.
Cliquer “Marquer comme corrigée”.
expected_results:
Carte disparait des erreurs actives.
Une trace conserve qu’elle a été “archivée”.
Pas de suppression de l'historique.
───────────────

🧪 E2E-T029
test_name: Filtres avancés : revoir uniquement les cartes à P(recall) < 50 %
test_id: E2E-T029
impliqué_EPICs: E04, E06
type: Curated session
description: |
Vérifie que l’utilisateur peut créer une session ultra-ciblée sur les cartes fragiles (via leur probabilité de rappel).
steps:

Aller dans "Rechercher des cartes" et filtrer par statut pour identifier les cartes fragiles.
Lancer une session ciblée sur le deck contenant ces cartes.
Réviser toutes les cartes listées.
expected_results:
Session construite uniquement avec les cartes filtrées.
Résumé spécifique : "10 cartes fragiles renforcées".
Le P est recalculé après session.
───────────────

🧪 E2E-T030
test_name: Tester l’export global après création de 1000 cartes
test_id: E2E-T030
impliqué_EPICs: E08, E09, E06
type: Performance extrême / stress test
description: |
Vérifie que l’application supporte les exports lourds de contenu, y compris après large volume (min. 1000 cartes).
steps:

Créer/importer 1000 cartes.
Réviser des sous-ensembles.
Exporter tout l’espace utilisateur (cartes, logs, scores).
expected_results:
Le fichier export est généré sans timeout.
Structure intègre (tags, liens deck/section OK).
