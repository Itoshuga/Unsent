# Sécurité et exploitation responsable

Statut : exigences de référence. En phase 1, Auth SSR vérifiée, RLS du profil privé, restrictions de colonnes, validation des formulaires, accès serveur protégé et en-têtes de base sont opérationnels et testés localement. Les contrôles concernant récits, fichiers, modération, administration et production restent à implémenter aux phases prévues. L’ouverture publique demeure conditionnée à leur recette.

Complément du 1 décembre 2026 : le backend de développement est le projet Supabase hébergé `iwuzsagrzmyxnpcsapzt`, explicitement demandé par le propriétaire. RLS/permissions et parcours compte ont été revérifiés sur ce projet ; aucune clé privilégiée dans le navigateur. Depuis la phase 3, le traitement privé d’images possède une clé serveur dans `.env.local` ignoré (0600), séparée des accès utilisateur/RLS. Les comptes de contrôle ont été révoqués/supprimés, sans envoi d’e-mail. Le script manuel de contrôle garde sa clé d’administration en mémoire seulement. Les tests CI utilisent maintenant des fixtures UUID sur le backend hébergé ; le secret Actions chiffré est réservé au job main, sans exposition au code des PR.

Les e-mails standards sont acceptés par échange PKCE avec le vérificateur du même navigateur ; seules les destinations internes compte/récupération sont autorisées. Pas d’URL de retour externe ni wildcard générale. La personnalisation des modèles est bloquée par l’offre gratuite avec fournisseur par défaut ; le SMTP personnalisé reste requis avant les inscriptions hors équipe. Confirmation d’adresse maintenue, aucun contournement par désactivation des confirmations. Détails et sources dans [DEVELOPMENT.md](DEVELOPMENT.md).

Sur le callback uniquement, l’échange de code précède tout rafraîchissement d’ancienne session : son nettoyage pourrait supprimer le vérificateur en attente. L’exclusion du proxy ne protège aucune route privée à elle seule ; le callback valide toujours son jeton et le compte vérifie l’utilisateur auprès d’Auth. Si le contexte de confirmation manque, une invitation neutre à se connecter par mot de passe ne constitue ni une preuve de confirmation ni une session. Un code inventé ou une URL `next` ne donne aucun accès. La récupération sans contexte exige une nouvelle demande. Aucun lien, cookie ou jeton du propriétaire n’est affiché dans les diagnostics ni conservé dans Git.

## Menaces et frontières

Les contenus et fichiers d’un créateur, commandes client et imports sont non fiables. Les menaces prioritaires : accès aux brouillons d’autrui, fuite de sauvegardes, XSS ou script de récit, médias malveillants, exposition de clés privilégiées, modification non autorisée d’une release, abus de publication et interface fictive trompeuse.

Le client facilite l’usage ; le serveur contrôle identité, autorisation, taille et schéma de chaque opération ; PostgreSQL et Storage appliquent leurs propres politiques. Une route masquée et une UUID difficile à deviner ne sont jamais une permission.

## Matrice de droits cible

| Ressource | Visiteur | Joueur authentifié | Auteur propriétaire | Modérateur |
| --- | --- | --- | --- | --- |
| Profil public, catalogue listé | Lecture publique des champs prévus | Idem | Modification de son profil | Action justifiée et auditée |
| Brouillon, layout, média privé | Aucun | Aucun sauf propriétaire | Lecture/écriture de son histoire | Pas d’accès général implicite ; revue ciblée autorisée |
| Release prête accessible | Lecture selon visibilité/autorisation | Idem | Nouvelle release, jamais modification des octets publiés | Bloquer visibilité/actifs par action tracée |
| Partie, événements, snapshots | Aucun | Uniquement ses propres parties | Aucun accès aux parties des lecteurs | Pas d’accès narratif privé ordinaire |
| Favoris et préférences | Aucun | Propres données | Propres données | Accès exceptionnel contrôlé |
| Évaluation | Lecture agrégée publiée | Une évaluation propre modifiable | Même règle | Retrait motivé |
| Signalement | Aucun accès aux dossiers | Créer et suivre son reçu limité | Même règle | Traitement autorisé |
| Audit admin, suspension | Aucun | Aucun | Aucun | Rôle serveur vérifié, MFA avant production |

Les rôles de modération ne proviennent jamais d’un champ de profil éditable par le client. Les vues publiques sélectionnent explicitement leurs colonnes et respectent les permissions ; ne pas exposer une table privée entière par une vue privilégiée.

## Authentification et politiques

Proposition initiale : e-mail/mot de passe, confirmation d’adresse et récupération par lien à usage limité, fourni par Supabase Auth. OAuth et identités anonymes distantes sont différés. Vérification des URLs de retour autorisées, limitation des tentatives et procédure de suppression/révocation de compte. Les mots de passe ne transitent pas dans les logs applicatifs.

Client SSR et client navigateur séparés. Vérifier les jetons côté serveur ; ne pas autoriser à partir du seul objet de session lu dans un cookie. Pour l’identité récente et les actions sensibles, relire l’utilisateur et son statut applicatif. Aucune réponse authentifiée ou contenant un `Set-Cookie` dans un cache public partagé. Source : [guide Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=framework&framework=nextjs).

RLS activée explicitement sur toutes les tables exposées ; refus par défaut ; politiques séparées SELECT/INSERT/UPDATE/DELETE et vérification de nouvelle ligne (`WITH CHECK`). Appartenance vérifiée par acteur et histoire, pas seulement sur une ligne principale. Les opérations sensibles passent par des fonctions limitées et des permissions interdisant les écritures directes alternatives. Tester utilisateur A contre B, utilisateur suspendu, visiteur et rôle modérateur. Source : [RLS Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security).

Clés publiques uniquement côté client, avec RLS ; clés secrètes/service role strictement serveur, hors Git et logs. Une clé privilégiée contourne des protections et ne doit pas être utilisée pour toutes les requêtes courantes. Les environnements local, recette et production sont séparés ; secrets dans la configuration d’exploitation. Actions serveur : vérifier origine et protection CSRF adaptée, session et permissions indépendamment des contrôles de formulaire.

## Contenu et fichiers

Texte narratif rendu comme texte, sans HTML exécutable. Si un format enrichi est ajouté : AST autorisé, liens limités et sanitation revue ; jamais `dangerouslySetInnerHTML` sur du contenu d’auteur. Aucun `eval`, script, iframe arbitraire, composant fourni par auteur ou chargement distant de module. CSP restrictive, en-têtes contre l’encapsulation abusive, politique de référent et limites de charge ; déployer d’abord la CSP en recette et corriger les violations réelles.

Les applications fictives ne réclament jamais de véritable identifiant, mot de passe, moyen de paiement ni permission réelle de contact. Pas de formulaire narratif se présentant comme un fournisseur réel. Les champs de saisie futurs ont un contexte fictif explicite, une longueur bornée et ne remontent pas les réponses libres aux statistiques de créateurs. L’appareil fictif n’a pas accès aux vrais SMS ou contacts.

Uploads initiaux : JPEG/PNG/WebP pour images et formats vocaux testés sur les navigateurs cibles. Liste blanche de MIME **et** inspection effective, taille/dimensions/durée bornées, noms d’objets serveur, quarantaine, décodage/réencodage des images et suppression de métadonnées inutiles. Refuser HTML et SVG d’auteur au premier périmètre. Aucun fetch serveur vers URL arbitraire sans contrôle SSRF ; pas d’import distant automatique.

Limites initiales proposées avant mesures : image ≤10 Mio et 8 192 px par dimension, vocal ≤25 Mio et 5 minutes, avec quota d’histoire transparent à définir selon le budget. Les limites s’appliquent avant upload puis après décodage pour prévenir les tailles annoncées trompeuses. L’encodage vocal final sera choisi après recette multiplateforme ; ni format universel ni transcodage gratuit ne sont présumés.

Storage privé pour brouillons et variantes, accès via politiques et signatures courtes après autorisation. Les URLs expirantes ne sont pas conservées comme identités de ressource. L’accès à un objet publié vérifie la release autorisée et son état de modération. Les tests privés utilisent un grant explicite sur une release, sans donner accès à son brouillon ; une révocation interdit les nouveaux accès réseau, sans prétendre effacer une copie déjà téléchargée. Source : [contrôle d’accès Storage Supabase](https://supabase.com/docs/guides/storage/security/access-control).

## Modération et données personnelles

Avant ouverture publique : règles communautaires/conditions d’utilisation, consentement de publication, classification et avertissements, signalement d’histoire/profil/média, file de traitement, retrait, suspension, voie de contestation et traitement des droits d’auteur. L’alpha reste privée avant cela. Commentaires publics et messagerie réelle entre utilisateurs ne font pas partie du premier périmètre.

Avant collecte réelle : inventaire des données, finalités, durées de conservation, région/hébergeur, procédure d’export/suppression et accès administratifs à faire valider. Les textes juridiques et conditions d’âge ne sont pas improvisés dans la préproduction technique. Ne pas présenter cette documentation comme une certification de conformité.

## Observabilité et reprise

Logs structurés avec code d’erreur, trace de requête, type/version de bloc et identifiants techniques minimisés ; aucun token, e-mail, texte privé de message ou réponse libre. Les logs navigateur ne remplacent pas un audit serveur. Actions sensibles : acteur, motif, cible et date, avec accès limité et rétention définie.

Mesurer latence de commit local, erreurs de sync, conflits, échecs de publication, rejets de droits et consommation stockage/bande passante. Pas d’analytics tiers initial ; statistiques agrégées anonymisantes à étudier en phase ultérieure. La disponibilité d’un service ou une offre commerciale ne remplace pas un test de restauration.

Avant production : sauvegarde PostgreSQL et inventaire/backup d’objets, scénario de restauration en environnement isolé, contrôle des permissions après restauration. Objectifs proposés RPO ≤24 h et RTO ≤1 jour pour sinistre plateforme, à confirmer selon offre et budget ; ils sont distincts de la sauvegarde locale par événement et ne sont pas garantis aujourd’hui. Incident : suspendre l’exposition, préserver l’audit, révoquer secrets touchés, restaurer sur copie et valider avant réouverture.

## Contrôles de phase 3

Les onze tables de gestion d’histoires/images ont RLS activé. Les requêtes réelles hébergées confirment : bucket privé, aucun INSERT direct authenticated sur story_drafts, aucun EXECUTE authenticated sur begin_story_image. Les accès intercomptes/API/Storage sont testés localement ; aucune tentative de mot de passe n’est relancée sur le compte du propriétaire pendant sa limitation.

L’audit hébergé signale uniquement la protection contre les mots de passe divulgués désactivée. Cette fonction est [réservée au forfait Pro et supérieur](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection) ; aucun forfait ni politique Auth n’a été modifié. Les contraintes de mot de passe et confirmations existantes sont conservées. Les limites de réconciliation Storage/SQL et de reprise après arrêt de processus sont explicites dans [PHASE_3_REVIEW.md](PHASE_3_REVIEW.md).

## Origines et contrôles exclusivement hébergés

L’[ADR 0006](decisions/0006-hosted-only-backend-and-request-origins.md) remplace la stratégie de tests locale. Les origines frontend sont exactes et partagées entre proxy, Next, cookies, callbacks et imports. Aucun wildcard public ni CSRF désactivé. Le formulaire Auth valide un protocole JSON borné et n’accepte que des destinations internes, y compris en cas de réponse transport malformée.

Les fixtures hébergées sont enregistrées avant création avec UUID et marqueur propres à l’exécution. Cleanup vérifie leur identité avant révocation/suppression ; aucun compte existant n’est énuméré ou utilisé. Une panne de nettoyage échoue explicitement. Le risque d’arrêt brutal du runner et la reprise de ses fixtures sont documentés, sans nettoyage global des données utilisateur. Les secrets ne figurent ni dans les arguments shell, ni dans les logs, ni dans Git ; le serveur et GitHub Actions les utilisent uniquement dans les opérations déjà autorisées.

## Contrôles de phase 4

Les treize tables publiques ont RLS activée sur le projet hébergé. Les fonctions Studio vérifient l’acteur actif, le propriétaire, la révision et les références ; les écritures directes dans les layouts sont révoquées. L’endpoint JSON borne le corps à 5 Mio et vérifie origine et identité. Le Studio utilise le JWT utilisateur ; aucune clé privilégiée ne sert à éditer une scène.

La reprise IndexedDB est cloisonnée par propriétaire/histoire/scène/session et limitée à sept jours, purgés à la prochaine ouverture. La déconnexion retire les copies du propriétaire et ferme les sessions d’édition des autres onglets de même origine. Une reprise ou un conflit demande un choix explicite. Les exports de travail contiennent les textes privés et restent à l’initiative de l’auteur.

L’audit hébergé après migration ne signale aucune nouvelle issue de schéma/RLS. L’avertissement Auth préexistant sur les mots de passe divulgués reste documenté ; aucun forfait, quota ou SMTP n’est modifié. Le contrôle final des bundles client ne trouve aucune des clés serveur configurées. La recette utilise exclusivement des identités synthétiques identifiées et révoquées/nettoyées ; aucun compte réel n’est utilisé.

## Contrôles de phase 5

Le Player et la source de simulation restent privés au propriétaire connecté. Le serveur lit le brouillon avec le JWT utilisateur/RLS, contrôle la révision pour le départ de simulation et n’expose aucun catalogue. Les fichiers restent derrière l’endpoint privé ; aucune URL Storage publique n’est créée. Le rendu narratif demeure du texte React et des images validées, sans HTML d’auteur ni script.

Les sessions IndexedDB sont isolées par propriétaire, histoire et mode, et nettoyées à la déconnexion. La transaction locale vérifie le head avant de publier une nouvelle projection ; une panne conserve l’état confirmé, un conflit suspend la version obsolète. La restauration valide source, identité, messages, reçus et horloges observées. Les modes simulation/play n’écrivent pas dans les mêmes enregistrements. La modification de variable temporaire est refusée hors simulation en pause.

Le contrôle JavaScript client ne trouve aucune des clés serveur configurées. Aucun schéma hébergé, forfait, quota Auth ou SMTP n’est modifié. Les sessions locales ne garantissent pas la conservation après effacement des données navigateur ; la sauvegarde et la reprise interappareils restent à la phase 6.
