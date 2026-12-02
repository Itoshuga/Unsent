# ADR 0009 — Ajout immédiat et configuration directe des blocs

Statut : adopté le 2 décembre 2026 à la demande du propriétaire.

## Problème

L’ajout depuis la bibliothèque et le glisser-déposer ouvraient seulement un formulaire, puis attendaient « Insérer le bloc ». Les configurations incomplètes étaient refusées. L’emplacement unique dans l’inspecteur limitait aussi la rédaction. Une histoire neuve n’a pas de conversation : les sélecteurs du message étaient donc vides, sans moyen de créer leurs prérequis dans le Studio.

## Décisions

Le format de brouillon accepte un attribut optionnel `draft: true` sur un bloc explicitement inachevé. Le schéma du document narratif exécutable reste strict et inchangé. Le Studio peut enregistrer et restaurer ces blocs, leurs propriétés partielles, leurs positions et leurs connexions ; le Player et la simulation les refusent avec un diagnostic lisible. Dès que la configuration et son contexte sont valides, le marqueur disparaît.

Chaque module décrit ses ports de brouillon indépendamment de la préparation du moteur. Les ports statiques restent disponibles pendant la rédaction ; le choix utilise les identifiants de ses options. Les versions inconnues, liens invalides et références renseignées vers des ressources absentes restent refusés. Les champs non choisis d’une adresse de transition valent `null`, afin de ne pas être interprétés comme une destination réelle par les protections SQL existantes. Aucune migration de schéma n’est nécessaire.

Un double-clic dans la bibliothèque, une activation au clavier, un dépôt sur le canvas ou une insertion dans la séquence ajoute le bloc immédiatement. Sur écran tactile compact, une activation simple remplit ce rôle. Les insertions entre blocs préservent les connexions existantes ; une insertion ambiguë d’un bloc à plusieurs sorties produit un bloc séparé et une explication, sans inventer un chemin narratif. Le placement du canvas reste indépendant du graphe.

Les neuf formulaires modulaires existants sont partagés entre édition dans le bloc, panneau droit et fenêtre dédiée. Les changements passent immédiatement dans la session commune, la copie IndexedDB et l’autosauvegarde avec révision. Une saisie continue est groupée en une étape d’historique ; un changement de champ ou une autre commande démarre une nouvelle étape. Annuler une propriété garde le bloc sélectionné lorsqu’il existe encore. Les clés des éditeurs ne dépendent plus du JSON de configuration, ce qui évite de remonter leurs contrôles pendant la rédaction.

L’emplacement est une préférence du compte, sauvegardée dans la clé scalaire `studio_editor_placement` des métadonnées utilisateur Supabase. Il ne sert jamais à une autorisation. `getUser` vérifie la session, `updateUser` met à jour cette seule clé, les autres métadonnées sont conservées et les valeurs sont limitées à `inline`, `sidebar`, `dialog`. Ce réglage est disponible depuis le compte et le Studio ; il n’est pas limité au navigateur comme les préférences d’apparence existantes. Aucun changement de permissions ni nouvelle dépendance.

## Ressources et concurrence

Un dialogue intégré crée des personnages puis des conversations. Les expéditeurs du message sont toujours issus des participants de la conversation choisie. Le dialogue et les listes distinguent explicitement l’absence de conversation. Les propriétés déjà rédigées restent dans le bloc pendant cette création.

La mutation de ressource utilise les commandes métier et dépôts existants. L’endpoint est limité aux commandes de sauvegarde de personnage/conversation, authentifié et protégé contre les origines étrangères, les corps trop grands et les révisions périmées. Avant mutation, il compare une empreinte de la scène et de son contexte ; après mutation, il vérifie la révision du reçu et l’empreinte du document. La session adopte le contexte partagé et sa révision, en conservant le document local et son historique. L’autosauvegarde est suspendue pendant cette transaction. Une réponse perdue peut être rejouée avec le même identifiant et la même intention ; une modification concurrente provoque un conflit visible.

Cette coordination est également utilisée par les imports d’images existants. Les transactions de ressources n’exécutent jamais de JavaScript provenant d’une histoire.

### Évolution du panneau gauche

Le Studio propose désormais des répertoires dans le panneau gauche et des formulaires distincts pour les personnages et les conversations. La route accepte également les commandes explicites de création, édition, placement et suppression des chapitres et des scènes. Elle vérifie les empreintes avant la mutation et charge la scène à la révision du reçu après la mutation. Le déplacement entre chapitres peut actualiser le graphe lorsque des transitions ciblent la scène déplacée. Les parcours correspondants figurent dans le [guide du Studio](../STUDIO_REVIEW.md).

## Vérification

Tests de modèle : brouillons explicites, refus de lecture, ports, références, presse-papiers, insertion avant l’entrée, historique groupé et adoption de ressources avec modifications locales conservées. Les neuf formulaires sont exercés contre les commandes réelles. Des parcours navigateur relisent les données distantes, les positions et la préférence du compte ; ils couvrent aussi sélection conversation/expéditeur et réessai après réponse interrompue. Le bilan de recette du Studio documente les navigateurs et limites observés.

Références : [métadonnées utilisateur Supabase](https://supabase.com/docs/reference/javascript/auth-updateuser), [nœuds personnalisés React Flow](https://reactflow.dev/learn/customization/custom-nodes), [glisser-déposer React Flow](https://reactflow.dev/examples/interaction/drag-and-drop).
