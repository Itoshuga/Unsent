# Bilan de phase 7 — Communauté

Date : 3 décembre 2026. La demande de poursuivre autorise cette phase. Le travail utilise une copie Git isolée pour préserver les interventions parallèles sur le Studio puis l’authentification. **Aucune phase 8 ni ouverture publique n’est engagée.** Le compte désigné par le propriétaire est autorisé à la recette ; son adresse n’est conservée dans aucun fichier du dépôt.

## Parcours livrés

**Découvrir** présente les vraies histoires volontairement inscrites au catalogue, leurs couvertures privées et leurs métadonnées publiées. Recherche plein texte, filtres, tris nouveautés/mises à jour/popularité/notes et pagination fonctionnent sur Supabase hébergé. Les sections mises en avant ne s’affichent qu’avec une sélection réelle. Les états fermé, vide, sans résultat, chargement, erreur et paramètres invalides sont prévus, sans contenu artificiel.

Chaque histoire dispose d’une fiche avec auteur, synopsis, description, langue, genres/tags, classification, avertissements, chapitres, statut et durée déclarés. Le lecteur commence la version présentée ou reprend sa propre partie, conserve ses favoris et sa liste à lire, puis peut évaluer après avoir lancé le récit. Une note par compte/histoire, de 1 à 5, reste modifiable ou retirable. L’auteur ne note pas son propre récit ; seules les moyennes et les quantités sont partagées.

**Mon profil et mes publications** propose une identité communautaire volontaire : pseudonyme unique, nom affiché et biographie. Elle ne reprend pas automatiquement les données privées du compte. Une présentation sélectionne explicitement une version déjà publiée par lien. Le brouillon reste indépendant ; aucune modification éditoriale ne remplace silencieusement le récit joué. Masquer un profil retire sa découverte et ses fiches sans effacer les parties.

**Ma bibliothèque** retrouve favoris, liste à lire et dernière partie publiée par histoire, avec filtres en cours/terminées et reprise. Une indication de nouveaux chapitres renvoie au contrat de continuation explicite de phase 6. Aucun pourcentage ne révèle les branches. Les anciennes parties, copies locales et exports restent accessibles dans **Mes parties**. L’en-tête connecté propose désormais Découvrir, Bibliothèque et Créer ; les visiteurs conservent leurs actions adaptées.

Les interfaces FR/EN reprennent la direction graphique existante : titres éditoriaux, surfaces papier/graphite, accent végétal et lecture claire des métadonnées. Les filtres secondaires se replient ; les réglages disposent de retours de sauvegarde, d’erreur et de conflit. Les composants et leurs styles restent dans le domaine Community, séparés du moteur narratif et du Studio.

## Architecture et accès

L’[ADR 0011](decisions/0011-closed-community-and-discovery.md) explique le choix d’un catalogue PostgreSQL et de projections serveur. Le [guide communautaire](COMMUNITY.md) détaille les parcours, les données, l’admission et les limites.

Quatre migrations additives sont appliquées au seul projet `iwuzsagrzmyxnpcsapzt` : `20261203082014`, `20261203082922`, `20261203090314` et `20261203092503`. Elles ajoutent six tables avec RLS, les index de recherche/collections et une projection invoker privée. Deux RPC invoker, sans `security definer`, sont exécutables uniquement par le rôle serveur. La session réelle, l’inscription à la recette et la propriété sont vérifiées avant une opération ; l’inscription est revérifiée dans SQL. Ni auto-inscription ni rôle administrateur attribué au navigateur.

Le contrôle distant confirme **25 tables publiques, toutes sous RLS**, sans droit client ou anonyme sur la projection du catalogue ni sur ses RPC. Le plan de migration est à jour. Le conseiller de sécurité ne rapporte que l’avertissement Auth préexistant sur la protection des mots de passe compromis ; aucun paramètre Auth, quota, SMTP, forfait ou origine permanente n’est modifié dans cette phase.

La fermeture concerne le catalogue et les profils. Le partage par lien déjà livré en phase 6 conserve ses règles : un membre connecté possédant le lien d’une release toujours partageable peut la lire sans être inscrit à la communauté. Une révocation communautaire n’est donc pas une suspension générale du compte ou un retrait de release.

Les notes et compteurs utilisent l’existence de parties et des identifiants de propriétaires distincts ; ils ne consultent pas les messages ou choix des lecteurs. Les copies de progression d’autrui ne sont jamais renvoyées. Une version devenue inaccessible ne divulgue pas ses métadonnées dans la bibliothèque ; seules les préférences déjà détenues restent retirables.

Profil et présentation utilisent des révisions attendues. Les intentions d’écriture possèdent un reçu transactionnel, conservé côté client lors d’une réponse perdue. Un même UUID ne peut pas porter deux contenus différents. Les préférences ciblent un champ explicite et ne s’écrasent pas entre elles. Le plafond de soixante nouvelles écritures réussies par minute est sérialisé par acteur ; rejouer un reçu ne consomme pas de nouveau quota.

La route HTTP impose origine exacte, schéma strict et corps de 16 Kio ; les lectures et réponses privées ne sont pas mises en cache publiquement. Les métadonnées envoyées aux formulaires de sélection sont réduites au titre nécessaire. Aucune nouvelle dépendance, aucun Realtime, aucun Docker ou Supabase local.

## Recette

Le code intégré `675c38f` inclut la refonte Auth de l’autre agent (`84479bc`), sans remplacement de son travail. Format, lint sans avertissement, typages stricts application/cœur, **178 tests unitaires**, trois gardes et build de production passent. Les **six cas API/Storage dans cinq fichiers** passent après les quatre migrations.

Les contrats ajoutés couvrent champs privilégiés, pseudonymes réservés, bornes de saisie et de notes, requêtes de recherche et conservation exacte des curseurs. Les contrôles SQL exercent accès croisés, absence d’auto-inscription, profils masqués, releases privées, immutabilité de projection, notes/agrégats, retrait de préférences connues et refus de sondage de données privées. La pagination est exercée avec vingt-six releases de fixture persistées par le vrai RPC de commit (24 + 2), sans doublon ; le quota et les reçus sont également contrôlés. Ces fixtures SQL isolent les politiques ; le parcours navigateur ci-dessous vérifie la publication complète depuis l’application. L’éligibilité d’un récit sans message est couverte.

Le nouveau parcours navigateur crée trois comptes synthétiques, importe une image originale, publie depuis l’API réelle, active profil et présentation, recherche le récit puis charge sa couverture privée. Le lecteur ajoute favoris/liste à lire, ouvre le Player, consulte la conversation, note et reprend après rechargement. Le parcours vérifie aussi profil de créateur, conflit avec conservation de saisie, réponse perdue après commit puis nouvelle tentative, retrait de découverte, compte hors recette, origine interdite et corps trop gros. Les contextes restent ouverts jusqu’à la révocation de leurs sessions et au nettoyage de leurs seules ressources.

**Les 18 parcours locaux ciblés passent sur Chromium, Firefox et WebKit mobile**, avec les scénarios compte/confirmation/récupération sur les deux hôtes, formulaires Auth, communauté, conversations du Player et projet/Studio. Les confirmations utilisent des jetons admin réels pour les seuls comptes de recette, sans envoi d’e-mail ; la délivrabilité et le parcours SMTP standard restent des vérifications distinctes après configuration par le propriétaire.

La recette visuelle du catalogue, de la fiche, des réglages et de la bibliothèque contrôle sept largeurs, de 320 à 1440 px, sans débordement horizontal de page, avec clair/sombre et catalogue anglais. Les onglets de filtre peuvent défiler à l’intérieur de leur zone sur téléphone. Les captures terminent les transitions de thème pour montrer leur état stable ; ce réglage ne désactive aucune assertion fonctionnelle. Le parcours Safari mobile repasse après cet ajustement de capture. WebKit desktop complète la matrice en CI Linux ; sa souris n’est pas revendiquée sur le pilote macOS de cet hôte.

La première campagne CI du code intégré (`675c38f`) termine 90 cas avec succès, un cas tactile non applicable exclu et un échec mobile réel : une saisie peut précéder l’hydratation du formulaire. Le correctif `165dbd8` mutualise la garde déjà utilisée par les formulaires de projets ; profil, présentation, note et préférences deviennent interactifs une fois leurs handlers prêts. Le test retient volontairement les scripts : l’ancien build échoue sur ce contrôle, le correctif passe sur Chromium, Firefox et Safari mobile.

La [campagne complète du correctif `5c6605c`](https://github.com/Itoshuga/Unsent/actions/runs/47090006708) est **verte**, contrôles et intégration compris : **95 E2E réussis et un cas non applicable exclu**, sur **96 cas dans 13 fichiers**, dont les quatre parcours de footer ajoutés entre-temps. Les six cas API/Storage passent également. Le cas de glisser-déposer desktop ne s’applique pas au profil tactile ; son alternative mobile reste testée.

Le footer partagé de l’autre agent (`c9395d9`) a été intégré dans `a6a1851`, sans conflit. Les contrôles de code, 178 tests unitaires et build repassent, puis les **12 parcours ciblés compte/communauté/footer/projet passent sur Chromium, Firefox et Safari mobile**. Les résultats de cette intégration sont conservés séparément des actualisations suivantes. Les résultats de chaque snapshot sont conservés séparément ; le correctif d’hydratation est ensuite vérifié comme indiqué ci-dessus.

Les diagnostics ont aussi fermé deux régressions : la navigation supérieure du Player est maintenant désactivée pendant une transaction ou une erreur de sauvegarde ; le test Auth attend réellement la fin de la déconnexion avant de créer une session sur l’autre hôte. L’attente du chapitre créé et de la suppression distante est alignée sur une fenêtre de quinze secondes : la trace de suppression montre une réponse 200 après 5,4 secondes. Le parcours communautaire attend aussi l’acquittement du dernier lot de progression avant de quitter le Player ; un lot encore en vol ne peut ainsi recréer une partie pendant le nettoyage. Un résidu du seul run local concerné a été repris après contrôle strict de son marqueur et supprimé ; aucun autre compte n’a été touché. Les quatre rejeux Firefox/Safari mobile passent après ces ajustements. Une campagne intermédiaire avait également rencontré les limites de cinq secondes sur le rangement de chapitre et un import Studio encore en traitement : les réponses serveur et captures confirment les opérations en cours, dont un rangement acquitté après 5,1 secondes. Seules ces deux attentes sont portées à quinze secondes (`e4e5b78`) ; les quatre parcours concernés Chromium/Safari mobile passent, sans modification de l’implémentation du Studio. Aucun contournement de session, filtre d’erreur navigateur ou assouplissement de permissions n’est introduit.

Le menu personnel et les pages de compte ajoutés ensuite par l’autre agent (`b541a3b`) sont conservés dans l’intégration `5f0c326`. Format/lint/typages, 178 tests unitaires et build repassent, puis les **six parcours compte/communauté passent sur Chromium, Firefox et Safari mobile**, y compris les deux hôtes, le chargement à scripts retenus et les sept largeurs. Les captures et le relevé ci-dessous sont actualisés sur cette intégration. La CI complète citée reste celle du code communautaire `5c6605c` ; aucune modification fonctionnelle de ce domaine n’est ajoutée après ce jalon.

## Performance, environnement et preuves

Le build intégré avec le menu personnel inspecte **38 bundles JavaScript client, sans clé serveur configurée détectée**. Somme gzip de toutes les routes : **493,8 Kio** ; ce total ne représente pas une page initiale. Les manifestes communautaires, bootstrap et polyfill compris, réutilisent quinze chunks : **222,1 à 227 Kio gzip** selon la route, sous le budget proposé de 250 Kio. Les chiffres excluent HTML/RSC, images et CSS ; aucune mesure de charge ou certification sur appareils physiques n’en est déduite. Le [relevé de bundles](reviews/phase-7/bundle-audit.json) conserve ces valeurs.

La prévisualisation de production utilise uniquement le port temporaire **3400**, configuré dans son processus, sans ajouter de callback Supabase. Elle est arrêtée après recette et sa copie temporaire d’environnement supprimée. Le fichier utilisateur reste ignoré en mode 600 ; son serveur 3000 est préservé et répond 200 sur les deux hôtes. Les routes catalogue anonymes redirigent vers la connexion sur localhost et 127.0.0.1 ; une commande valide sans session reçoit 401.

Captures produites avec les seuls comptes de test, supprimés après recette. L’aplat vert est la couverture originale de leur fixture, pas une histoire de démonstration conservée dans le catalogue :

- [Catalogue sur ordinateur](reviews/phase-7/catalogue-desktop.png).
- [Catalogue anglais sombre](reviews/phase-7/catalogue-en-dark.png).
- [Profil et publications sur ordinateur](reviews/phase-7/creator-settings-desktop.png).
- [Fiche sur Safari mobile](reviews/phase-7/story-mobile.png).
- [Bibliothèque sur Safari mobile](reviews/phase-7/library-mobile.png).

Les jalons sont commités progressivement : schéma/contrats (`be48d1f`), confidentialité/éligibilité (`cd56de1`), navigation sûre du Player (`e8b5f23`), interfaces/parcours (`74ed0e1`), attentes de recette (`eeb82b3`) et intégration Auth (`675c38f`). Ils sont poussés sur `main`, toujours branche par défaut, sans réécriture. Le contrôle après CI confirme zéro compte synthétique communautaire restant, l’inscription réelle conservée et le plan distant à jour. `AGENTS.md` est inchangé.

## Limites et point d’arrêt

Recherche par mots complets, listes de facettes bornées à cent valeurs, choix parmi les cent releases récentes et classements évolutifs entre pages sont explicites dans le guide. La bibliothèque regroupe la dernière partie par histoire ; elle ne remplace pas l’accès aux anciennes parties ou archives de phase 6. Une note atteste un lancement, pas une lecture intégrale ni une résistance à la fraude.

Avatar/bannière personnalisés, commentaires, suivi de créateurs, recommandations avancées, signalements et modération/admin ne sont pas annoncés opérationnels. Les profils utilisent une initiale typographique. Les reçus d’écriture ne sont pas purgés automatiquement ; rétention, supervision et limitation des lectures doivent être finalisées avant ouverture. La bibliothèque froide hors connexion attend la PWA de phase 9. Le SMTP reste reporté par le propriétaire.

**Arrêt avant phase 8.** Le prochain lot narratif doit être choisi après retour sur cette livraison ; appels, vocaux, galerie, notes et nouveaux blocs ne sont pas commencés automatiquement.
