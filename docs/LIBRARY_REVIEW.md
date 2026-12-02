# Bibliothèque d’auteur — 2 décembre 2026

Refonte de `/[locale]/stories` demandée par le propriétaire pour clarifier la page et la création. La phase 6 reste non commencée.

## Parcours

La page donne la priorité aux brouillons : en-tête court, action « Nouvelle histoire », recherche par titre, tri par modification ou ordre alphabétique, puis cartes de projets. Chaque carte ouvre la présentation existante et montre la couverture privée lorsqu’elle existe, la langue, le nombre de chapitres et la date de modification. Une initiale sert de repère graphique en l’absence de couverture ; aucun visuel narratif ou chiffre de progression n’est inventé.

La création passe dans un dialogue natif : titre et langue au premier niveau, personnage joueur et titres du premier chapitre et de la première scène dans des options repliées. Une autre langue reste possible. Les champs avancés vides reprennent les valeurs proposées. L’annulation conserve la saisie pendant la visite ; le focus revient au déclencheur. Le dialogue retient le focus, accepte Échap et le clic extérieur, puis reste ouvert avec les saisies lors d’une erreur serveur. Les commandes de fermeture sont désactivées pendant la création pour éviter une opération invisible.

Le raccourci de création de l’accueil conserve son lien `stories#new-story` : il ouvre directement le dialogue, puis l’ancre est retirée à la fermeture. Ce parcours est exercé dans les E2E de bibliothèque.

La liste vide, la recherche sans résultat et le chargement ont des présentations dédiées. Le dialogue défile sur les petits écrans et conserve une taille de texte de 16 px pour les saisies mobiles. Les thèmes clair/sombre et les traductions FR/EN partagent les mêmes composants.

## Architecture et limites

La page serveur conserve l’authentification, les résumés privés et la pagination par curseur. L’interface de bibliothèque, les cartes, le dialogue, leurs textes et leurs styles sont séparés dans `src/domains/stories/ui/`. Le formulaire commun des autres écrans n’est pas modifié. La création utilise la même action serveur, les mêmes identifiants de commande stables et les mêmes validations. Les suppressions incomplètes gardent leur formulaire de reprise et leur confirmation.

Après création, le routeur Next.js ouvre le projet sans interrompre le document en cours : le rechargement immédiat provoquait une erreur de flux dans Firefox et Safari. Le dialogue replace explicitement le focus sur le titre à chaque ouverture, y compris après un premier passage par le raccourci de l’accueil.

La recherche et le tri s’appliquent aux **50 histoires au maximum de la page chargée**, avec une indication visible dès qu’il existe plusieurs pages. Le compteur concerne les éléments affichés. Les curseurs, le lien vers les histoires plus anciennes et le retour aux plus récentes restent disponibles. Aucun changement de schéma, de RPC, de permissions, de configuration distante ou de dépendances.

Les couvertures passent par la route privée existante et ne produisent aucune URL publique. Une erreur de miniature conserve le repère graphique et l’accès à l’histoire. La validation littéraire, la publication et les nouvelles fonctions communautaires restent hors de ce périmètre.

Les dates des cartes utilisent UTC, indiqué dans l’horodatage détaillé, pour rester identiques au rendu serveur et dans un navigateur utilisant un autre fuseau. Le parcours de bibliothèque est également exécuté avec le fuseau `Pacific/Kiritimati` et contrôle les erreurs JavaScript.

## Vérification

Format, lint et typages application/cœur réussis ; 135 tests unitaires passent. Les nouveaux parcours hébergés vérifient recherche sans accents, tri, résultat vide, annulation avec conservation des champs, retour du focus, erreur de langue puis réessai, personnalisation du point de départ et persistance réellement relue depuis le serveur. Le parcours auteur complet existant vérifie aussi la miniature privée dans la bibliothèque, le Studio/Player, les conflits, la duplication, la suppression et l’accès anonyme refusé. Les fixtures utilisent uniquement des comptes synthétiques à UUID, avec révocation des sessions et nettoyage.

Le build de production réussit. Les **trois E2E de bibliothèque Chromium, Firefox et Safari mobile** passent sur la prévisualisation de production du port 3100. Le parcours auteur complet Chromium passe également sur le serveur de développement. Les sept largeurs 320, 375, 620, 768, 834, 1101 et 1440 px sont contrôlées : aucun débordement horizontal de la page ou du dialogue. Le fond de page reste inaccessible au clavier pendant l’ouverture du dialogue et Échap le ferme. Aucune erreur JavaScript observée pendant la recette visuelle. La prévisualisation temporaire est arrêtée ; le serveur du propriétaire sur 3000 est préservé.

Captures réalisées avec des brouillons synthétiques, sans ressources multimédias téléversées pour les captures. Les couvertures privées sont vérifiées dans le parcours auteur avec son image synthétique.

- [Bibliothèque sur ordinateur](reviews/library-2026-12/library-desktop.png)
- [Bibliothèque mobile](reviews/library-2026-12/library-mobile.png)
- [Version sombre en anglais](reviews/library-2026-12/library-desktop-dark-en.png)
- [Version sombre sur mobile](reviews/library-2026-12/library-mobile-dark.png)
- [Création sur ordinateur](reviews/library-2026-12/creation-desktop.png)
- [Création mobile](reviews/library-2026-12/creation-mobile.png)
- [Première visite sans histoires](reviews/library-2026-12/empty-desktop.png)
