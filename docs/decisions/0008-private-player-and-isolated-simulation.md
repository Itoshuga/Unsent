# ADR 0008 — Player privé et simulation isolée

Date : 2 décembre 2026. La demande de poursuivre autorise la phase 5. Les commits et pushes restent progressifs sur main. Supabase reste exclusivement hébergé ; publication, releases distantes et synchronisation de parties restent en phase 6.

## Un seul moteur

Le Player et l’aperçu Studio utilisent `prepareContent → initialize → decide → restoreState`, sans seconde implémentation narrative. Les huit blocs initiaux sont conservés ; `message.image` ajoute une pièce jointe image aux messages, avec ressource privée existante et alternative textuelle. Aucun format audio/vidéo n’est annoncé pris en charge par une interface vide.

Une commande `simulation.variable` est autorisée seulement dans une simulation en pause. Elle valide portée/type et passe par les événements et reçus du moteur ; elle ne modifie aucune définition d’auteur. Les valeurs sont temporaires à cette session de test.

## Copie de contenu

Une session conserve sa propre copie validée du récit et un identifiant de snapshot. Modifier le brouillon, même son layout, ne change pas cette copie. L’adaptateur inclut les scènes transitivement référencées depuis le départ choisi ; les scènes sans rapport encore vides ne bloquent pas un test. Les scènes incluses restent strictement validées : aucune fin ou connexion n’est inventée. Démarrer depuis un chapitre/scène/bloc initialise les variables par défaut, sans prétendre avoir joué les scènes précédentes.

Un manifeste de présentation conserve biographie, téléphone fictif, couleur et métadonnées d’images en dehors du moteur. L’accès aux images reste authentifié et limité au propriétaire du brouillon. Une copie locale n’épingle pas encore leurs octets : leur suppression peut rendre l’image indisponible, état explicitement affiché.

## Persistance locale

Un espace IndexedDB distinct du Studio sépare propriétaire, histoire et mode `play`/`simulation`. Une transaction compare la version locale, conserve l’état de contrôle/attentes/reçus et le téléphone, et ajoute seulement les nouveaux messages dans un store séparé. Le contenu figé est écrit une seule fois, ou remplacé atomiquement après confirmation de recommencement. Aucun ancien message n’est réécrit à chaque événement.

Le coordinateur attend le commit avant affichage ou son. Un quota/abort conserve l’état confirmé et la proposition exacte pour réessai. Un conflit d’onglets suspend la session obsolète. La reprise recompose et valide le checkpoint avec le moteur ; une incompatibilité ne provoque aucun effacement silencieux. La déconnexion nettoie les sessions locales du propriétaire et ferme les lecteurs des autres onglets de même origine.

Le temps actif est observé par une horloge hôte monotone et suspendu lorsque l’onglet est masqué. Une observation locale est conservée périodiquement et lors du masquage ; un arrêt brutal peut perdre le dernier intervalle non commité, jamais un message confirmé. Les délais écoulés gardent leur échéance absolue. La vitesse de simulation agit sur l’horloge injectée et la présentation, sans réécrire les durées des blocs.

## Interface

Accueil du téléphone, Messages, Contacts, Notifications et Réglages sont des applications contrôlées par un registre mainteneur et les paramètres d’auteur. Les badges dérivent des séquences et marqueurs de lecture ; ouvrir une conversation ne commande pas le moteur. La vue mobile est bord à bord, desktop affiche un cadre original. Historique paginé, choix natifs, mouvements réduits et son synthétisé original facultatif ; aucun accès aux contacts ou notifications système.

Cette phase expose uniquement la lecture privée du propre brouillon et les simulations. Elle ne constitue ni une publication ni une synchronisation entre appareils. Les limites SMTP et le forfait Supabase ne changent pas. Aucune nouvelle dépendance n’est nécessaire.

## Références techniques

La transaction et son annulation suivent le contrat [IndexedDB du W3C](https://www.w3.org/TR/IndexedDB/). La confirmation de `transaction.done` précède la présentation. Le son reste soumis à l’activation utilisateur et à la reprise du contexte décrites par [Web Audio du W3C](https://www.w3.org/TR/webaudio/).
