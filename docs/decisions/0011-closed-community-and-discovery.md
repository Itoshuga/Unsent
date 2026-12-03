# ADR 0011 — Découverte communautaire en recette fermée

Date : 3 décembre 2026. La demande de poursuivre autorise la phase 7, sans ouverture publique ni début de phase 8.

La communauté exige une session vérifiée et une inscription explicite dans `community_members`. Les migrations n’autorisent aucun compte par défaut. Le compte désigné par le propriétaire est inscrit séparément, sans conserver son adresse dans le dépôt. Révoquer cette inscription bloque immédiatement les nouvelles requêtes. Les profils et le catalogue ne sont pas accessibles anonymement ; l’ouverture attend la modération de phase 10.

Un profil communautaire est volontaire et distinct du nom privé du compte : pseudonyme unique, nom affiché et biographie. Les profils masqués et leurs publications sortent de la découverte. Aucune adresse de compte ni donnée de progression n’est projetée. L’identité visuelle initiale utilise une initiale typographique ; aucun téléversement d’avatar ou bannière fictif n’est proposé.

L’auteur choisit explicitement une release partageable par lien pour présenter son histoire. Une seule fiche par histoire référence cette version figée, avec projection de ses métadonnées et nombre de chapitres. Les modifications du brouillon ne changent pas le catalogue. Le passage de la release en privé/retrait/blocage, la désactivation du profil ou la révocation de l’auteur retirent la fiche des résultats sans effacer les sauvegardes. Une mise en avant est réservée aux mainteneurs ; les sections vides ne sont pas remplies artificiellement.

PostgreSQL fournit la recherche plein texte (`simple`, mots complets, opérateurs web), un index GIN et des filtres issus des données publiées. Les tris utilisent les dates réelles, les joueurs uniques/favoris ou les évaluations, sans recommandations personnelles simulées. Les résultats utilisent une pagination par curseur avec ordre secondaire stable ; les compteurs restent évolutifs entre pages.

Favoris, liste à lire et évaluations sont uniques par compte/histoire et survivent aux nouvelles versions. Une note de 1 à 5 nécessite une partie publiée créée par le Player, y compris pour un récit sans message. Ni les compteurs ni l’éligibilité ne consultent les messages ou les choix ; l’auteur ne note pas sa propre histoire. Les agrégats n’exposent pas l’identité des évaluateurs. Les commentaires et les recommandations avancées restent hors de cette phase.

La bibliothèque réunit les préférences et la dernière partie publiée par histoire, avec filtres, reprise et indication de nouvelle version. Elle ne calcule aucun pourcentage linéaire sur un récit ramifié. Les anciennes parties restent liées à leur release ; la continuation continue d’utiliser le contrat de phase 6.

Toutes les nouvelles tables ont RLS et lectures directes limitées au propriétaire. Les projections communautaires passent par le serveur et des RPC `security invoker` réservées au rôle serveur, avec contrôle d’inscription également en SQL. Les vues de projection sont invoker et non accordées aux clients. Aucun privilège de lecture générale des profils privés ou des parties d’autrui n’est ajouté. Les écritures partagées utilisent une révision ; les préférences utilisent des mises à jour explicites idempotentes.

Aucune dépendance, aucun Realtime, aucun Docker ou Supabase local. Le connecteur ne voit pas le projet autorisé ; la CLI 3.4.0 cible explicitement `iwuzsagrzmyxnpcsapzt`. La migration est relue et son plan vérifié avant application sur cet environnement partagé.

Références : [recherche plein texte Supabase](https://supabase.com/docs/guides/database/full-text-search), [RLS et grants](https://supabase.com/docs/guides/database/postgres/row-level-security).
