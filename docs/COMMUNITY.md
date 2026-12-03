# Communauté — fonctionnement et exploitation

La phase 7 ajoute la découverte aux versions immuables de phase 6. Le catalogue et les profils restent réservés aux comptes inscrits à la recette. Voir l’[ADR 0011](decisions/0011-closed-community-and-discovery.md) et le [bilan de recette](PHASE_7_REVIEW.md). L’ouverture au public nécessite toujours modération, administration et validation de phase 10.

## Parcours

Après connexion, **Découvrir** ouvre `/fr/community` ; les mêmes routes existent sous `/en`. **Bibliothèque** retrouve les favoris, la liste à lire et la dernière partie publiée de chaque histoire. **Créer** conserve l’accès aux brouillons privés ; **Mes parties** reste disponible pour les anciennes parties, les copies locales et les exports.

Dans **Mon profil et mes publications**, choisir un pseudonyme unique, un nom affiché et une biographie, puis activer la visibilité du profil. Cette identité est distincte du nom privé du compte. Pour présenter une histoire, publier d’abord une version **par lien** depuis le projet, sélectionner cette version dans les réglages communautaires, puis activer sa présentation. Une publication par lien n’ajoute jamais automatiquement une histoire au catalogue.

La fiche reprend les métadonnées figées de la version sélectionnée : couverture, titre, synopsis, description, langue, genres, tags, classification, avertissements et chapitres. L’auteur déclare séparément le statut de publication et une durée estimée facultative. Une modification du brouillon ne change pas cette fiche. Pour présenter une nouvelle version, la sélectionner explicitement.

Masquer le profil, désactiver la présentation, révoquer l’auteur de la recette ou rendre la version privée/retirée/bloquée retire l’histoire de la découverte. Cela ne supprime pas les sauvegardes. Les règles de partage de phase 6 restent distinctes : un membre connecté possédant le lien d’une version encore partageable peut toujours la lire, même sans accès au catalogue fermé.

## Recherche et bibliothèque

La recherche PostgreSQL porte sur les mots complets du titre, du synopsis, de la description, des genres et des tags, avec les opérateurs de `websearch_to_tsquery` et la configuration `simple`. Ce n’est pas une recherche approximative : aucune correction des fautes, lemmatisation française ou équivalence générale des accents n’est annoncée. Le lien du créateur ouvre ses publications ; la recherche de comptes n’est pas proposée.

Les filtres portent sur genre, tag, langue, âge et statut de publication. Les choix de genres/tags/langues viennent des fiches visibles ; chaque liste est bornée à cent valeurs. Les tris utilisent les nouveautés, les mises à jour, les joueurs uniques avec favoris, ou les évaluations réelles. La mise en avant est éditoriale et réservée aux mainteneurs ; sa section n’apparaît pas sans sélection.

Catalogue, profil de créateur et bibliothèque utilisent des pages de vingt-quatre éléments. Le serveur lit un élément supplémentaire pour proposer la suite. Les curseurs conservent la précision du timestamp PostgreSQL et un identifiant secondaire stable. Les dates, classements et préférences peuvent changer entre deux pages : cette navigation n’est pas un instantané transactionnel de l’ensemble du catalogue.

Les favoris et la liste à lire sont indépendants. La bibliothèque regroupe ces préférences et la dernière partie publiée par histoire ; elle peut être filtrée en cours, terminées, favoris ou à lire. Une partie reste attachée à sa version. L’indication de nouveaux chapitres ne migre rien : la continuation explicite et sa vérification restent celles de phase 6. Aucun pourcentage ne révèle les branches ou fins secrètes.

Les métadonnées d’une histoire devenue inaccessible ne sont pas projetées dans la bibliothèque. Le lecteur peut toutefois retirer ses propres préférences existantes. Les parties plus anciennes, archives et données locales restent accessibles depuis **Mes parties**, selon les droits de leur version. La bibliothèque communautaire nécessite le réseau ; l’ouverture froide hors connexion reste à la PWA de phase 9.

Le choix de version dans les réglages propose les cent releases les plus récentes du compte ; une présentation existante reste retirable même si sa version sort de cette liste. Le serveur ne transmet au formulaire que le titre nécessaire à ce choix.

## Notes et compteurs

Une évaluation de 1 à 5 est unique par compte et histoire, modifiable et supprimable. Elle exige qu’une partie publiée ait été créée par le Player ; un récit sans message reste évaluable. L’auteur ne note pas sa propre histoire. Cette condition atteste un lancement, sans certifier une lecture intégrale ni constituer un système anti-triche.

La moyenne et le nombre d’évaluations sont partagés ; les notes individuelles et leurs auteurs ne le sont pas. Le nombre de joueurs compte les propriétaires distincts de parties, hors auteur. Ces calculs utilisent les identifiants de parties et l’index `(release_id, owner_id)` ; ils ne lisent ni messages, ni choix, ni contrôle narratif.

## Accès et données

Les six tables `community_members`, `community_profiles`, `community_listings`, `community_shelves`, `community_ratings` et `community_commands` ont RLS et lecture directe limitée à leur propriétaire. Les clients n’ont pas de droit d’écriture directe. La projection `community_catalog`, `read_community` et `write_community` sont réservées au rôle serveur et restent `security invoker`, avec `search_path` vide.

Chaque requête vérifie la session Supabase, puis l’inscription à la recette. Les RPC revérifient l’inscription en base ; les écritures contrôlent propriété, visibilité, limites et révision. La route POST vérifie aussi l’origine exacte, un schéma strict et un corps de 16 Kio maximum. Les réponses privées sont `no-store` et varient sur Cookie. Aucune adresse de compte, clé serveur ou progression d’un autre lecteur n’est envoyée aux composants communautaires.

Profil et présentation utilisent une révision attendue : un conflit conserve la saisie et refuse l’écrasement. Chaque intention d’écriture possède un UUID et un reçu transactionnel ; une réponse perdue se réessaie sans nouvelle mutation ni double consommation de quota. Un UUID réutilisé avec un autre contenu est refusé. Les préférences modifient un champ explicite, sans bascule aveugle.

Un verrou par acteur borne à soixante nouvelles écritures réussies par minute. Les reçus ne sont pas purgés automatiquement. Politique de rétention, supervision, limitation des lectures et essais de charge à grande échelle restent à définir avant ouverture commerciale ; aucun résultat de charge n’est revendiqué ici.

## Admission à la recette

L’application ne propose aucune auto-inscription à la communauté. Un mainteneur autorisé inscrit uniquement l’UUID du compte demandé depuis la connexion d’administration au projet hébergé :

```sql
insert into public.community_members (user_id)
values ('<uuid-du-compte-autorise>')
on conflict do nothing;
```

La révocation retire uniquement cette inscription :

```sql
delete from public.community_members
where user_id = '<uuid-du-compte-autorise>';
```

Ne pas placer d’adresse, de mot de passe ou de clé dans une migration ou le dépôt. Le compte désigné par le propriétaire a été inscrit séparément. Révoquer un accès communautaire ne supprime ni son compte ni ses créations et ne remplace pas un futur retrait de publication ou une suspension de modération.

## Recette technique

`npm run check` couvre les contrats et la compilation ; `npm run db:test` couvre les règles SQL avec comptes synthétiques isolés. Le parcours `tests/e2e/community.spec.ts` publie depuis l’API réelle, importe une couverture privée, vérifie le catalogue, joue, note et reprend la bibliothèque. Il teste également réponse perdue, conflit, accès hors recette, origine interdite et corps trop gros.

Pour produire les captures et vérifier les débordements sur sept largeurs pendant ce même parcours :

```sh
UNSENT_VISUAL_REVIEW=1 npm run test:e2e -- -- tests/e2e/community.spec.ts --project=chromium
```

Les comptes et ressources sont créés sous UUID pour le run et nettoyés en révoquant leurs sessions. Le compte réel autorisé n’est jamais une fixture. Aucun e-mail n’est envoyé et aucun service local Supabase ou Docker n’est démarré.
