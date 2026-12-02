# Refonte de l’accueil — 2 décembre 2026

Mission transversale demandée par le propriétaire après la phase 5. **La phase 6 n’est pas commencée.** Le périmètre couvre uniquement l’accueil et son en-tête partagé ; aucune migration, fonction de publication ou modification de configuration Supabase.

## Ajustement du hero et de l’en-tête

À la demande du propriétaire, le texte et les deux actions du hero sont maintenant visibles dès le rendu HTML, sur un overlay permanent. La vidéo silencieuse tourne en boucle en arrière-plan ; les commandes pause, reprise, passage et relecture sont supprimées. L’image fixe reste le repli sans JavaScript, en cas de refus de lecture ou d’erreur média. Mouvements réduits et économie de données évitent le téléchargement vidéo ; le changement de préférence de mouvements est pris en compte pendant la visite. La vidéo se met en pause dans un onglet masqué et reprend lorsqu’il redevient visible.

Le sélecteur FR/EN utilise un menu natif `details/summary`, avec les noms des langues, la langue active et une fermeture par Échap ou clic extérieur. Les liens rechargent le document pour mettre à jour sa langue ; avec JavaScript, ils conservent aussi les paramètres et l’ancre. Le bouton de réglages de l’en-tête est remplacé par une icône soleil/lune/écran qui parcourt clair → sombre → système, avec un libellé accessible indiquant le thème actuel et le suivant. L’enregistrement réutilise IndexedDB, le contrôle de révision et les cookies existants ; le réglage de mouvements réduits est préservé. Le formulaire des préférences et le bouton partagent l’application des réglages au document.

Recette de l’ajustement : format, lint, typages application/cœur, 135 tests unitaires et build de production réussis. Les dix parcours accueil/préférences passent sur Chromium, Firefox et Safari mobile, soit **30 E2E**, en développement puis sur le build de production. Ils vérifient notamment la boucle vidéo, les replis, les liens sans JavaScript, le changement de langue et le cycle des trois thèmes avec rechargement, sans perte du réglage de mouvements réduits. Aucun nouveau compte de test ni changement du backend n’est nécessaire.

Le cadrage du header et du menu de langues est contrôlé en FR/EN à 320, 375, 480, 500, 600, 768, 834, 1101 et 1440 px : aucun débordement horizontal, chevauchement de commandes ou menu hors écran. Le changement de langue conserve aussi les paramètres et l’ancre sur une page interne. Aucune erreur JavaScript observée pendant ce contrôle. La prévisualisation temporaire sur 3100 est arrêtée ; le serveur de développement sur 3000 est préservé. Les problèmes locaux de permissions Turbopack et d’origine de la première recette ont été résolus sans changement de la configuration permanente.

- [Hero immédiat sur ordinateur](reviews/home-2026-12/home-immediate-desktop.png)
- [Hero immédiat sur mobile](reviews/home-2026-12/home-immediate-mobile.png)
- [Sélecteur de langue sur mobile](reviews/home-2026-12/language-selector-mobile.png)

### Finition du sélecteur de langue

Le déclencheur adopte une surface discrète, un contour et un chevron animé ; le menu flottant affiche les codes FR/EN, les noms et la langue active. L’animation concerne uniquement le menu sous le bouton et respecte les mouvements réduits. La marge globale de 16 px appliquée aux résumés ouverts est neutralisée pour ce composant : elle faisait remonter le déclencheur de 8 px. Ses dimensions restent maintenant fixes à l’ouverture comme à la fermeture.

Format, lint, typages et build passent, ainsi que les 15 E2E d’accueil Chromium/Firefox/Safari mobile. Les positions du bouton, de son texte, des commandes et du header restent identiques avant/après ouverture et fermeture sur Chromium, Firefox et WebKit, aux huit largeurs 320, 375, 480, 600, 768, 834, 1101 et 1440 px, sur l’accueil FR et une page interne EN. Le menu reste sous le bouton et dans le viewport.

Les sections suivantes conservent les preuves historiques de la refonte initiale, dont les anciennes commandes vidéo et captures.

## Résultat initial

Le hero utilise la vidéo fournie en plein cadre, sans son et sans boucle. À la fin des 19,32 secondes, l’image extraite à 19,24 secondes demeure en fond ; le titre et exactement deux actions apparaissent au centre. Le lecteur vidéo est alors arrêté. Des commandes permettent de mettre en pause, reprendre, passer ou revoir l’introduction. « Passer » place le focus sur l’action principale.

Un visiteur peut entrer dans l’histoire via l’inscription ou découvrir le concept. Un membre retrouve ses histoires et ses préférences ; le bloc final lui propose de créer un brouillon. La session est toujours vérifiée côté serveur avec `auth.getUser()`, mutualisé pour la requête. Aucun état local ne remplace cette vérification.

L’en-tête superposé au film conserve le logo fourni et sépare présentation, langue et compte. Le menu compact est un `details/summary` natif, utilisable au toucher et sans JavaScript ; il se ferme après navigation et avec Échap lorsque JavaScript est actif. Les autres pages conservent une surface d’en-tête opaque ; Studio et Player restent en plein écran.

Les sections expliquent le téléphone narratif, l’expérience de jeu, la création et les étapes de rédaction. Les illustrations du téléphone et des ramifications sont des compositions originales, identifiées comme exemples. Le texte distingue le Studio et la lecture privée disponibles de la publication et de la communauté à venir. Les versions FR et EN sont complètes.

## Média et accessibilité de la refonte initiale

Une seule version vidéo est sélectionnée au démarrage : 1080p sur grand écran, 720p sous 768 px. Les fichiers font environ 2,5 Mo et 1,3 Mo ; l’image finale pèse environ 30 Ko. Aucune nouvelle dépendance n’est ajoutée. Les paramètres et empreintes des trois dérivés figurent dans [LICENSES.md](LICENSES.md).

Le système de mouvements réduits et le réglage interne évitent le téléchargement vidéo automatique. L’économie de données du navigateur produit le même résultat lorsqu’elle est exposée. Une lecture explicitement demandée reste possible. Le refus de `play()`, une erreur média ou un démarrage restant bloqué sept secondes affichent les actions sur l’image finale. Une feuille de style `noscript` rend le contenu et les liens accessibles sans JavaScript, sans double titre.

Le film est décoratif et n’apporte aucune information indispensable. Il n’est pas lu par les technologies d’assistance. Le texte et les liens restent hors de la navigation clavier pendant leur masquage via `visibility`. La vidéo s’arrête lorsque l’onglet devient invisible ; la reprise demande une action explicite. Les écouteurs, la tentative de lecture et les chargements sont nettoyés en quittant l’accueil. Les comportements reposent sur les événements natifs [ended](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/ended_event) et les règles de [lecture automatique](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/autoplay).

## Recette initiale

Le build de production a été créé et servi dans une copie temporaire sur 3100. Le serveur du propriétaire sur 3000 est préservé. Son cache Next.js plaçait l’indicateur de développement en haut à droite, au-dessus du menu mobile. Son réglage natif est repositionné en bas à gauche et le clic du menu est vérifié après rechargement ; ce réglage reste local au cache de développement. Aucun port de recette n’est ajouté aux origines permanentes ni aux redirections Supabase.

Format, lint sans avertissement, typages stricts application/cœur, **135 tests unitaires**, trois gardes de fixtures et build de production passent. Les cinq nouveaux parcours d’accueil couvrent lecture/pause/reprise/fin/relecture/passage, mouvements réduits et menu compact, autoplay refusé, média indisponible et navigation sans JavaScript. Les tests de navigation existants utilisent les mouvements réduits pour vérifier les liens ; les nouveaux parcours exercent réellement le lecteur vidéo.

La lecture complète de 19,32 secondes a également été observée sans avance rapide : `ended=true`, `paused=true`, `currentTime=duration=19.32`, sans erreur JavaScript. Les replis économie de données et chargement bloqué ont été vérifiés dans un navigateur. Les commandes pause, reprise, passage et navigation du menu ont également été exercées au clavier natif dans WebKit desktop macOS ; Option-Tab conserve la navigation native macOS entre liens. Le réglage interne enregistré est exercé depuis le formulaire des préférences jusqu’au retour sur l’accueil. Aucune requête MP4 n’est émise lors de l’ouverture avec les mouvements réduits.

Captures revues en production : grand écran 1440 × 1000, mobile 375 × 812, petit écran 320 × 568, tablette 834 × 1112 et paysage 812 × 375, en FR/EN et clair/sombre. Aucun débordement horizontal constaté sur ces formats. Cette recette avec navigateurs automatisés ne constitue pas un profilage de performances sur des appareils physiques.

- [Accueil ordinateur](reviews/home-2026-12/home-desktop.png)
- [Accueil mobile](reviews/home-2026-12/home-mobile.png)
- [Menu compact sombre](reviews/home-2026-12/header-menu.png)

La recette locale globale du build final passe : **trois suites API/Storage et 36 E2E Chromium, Firefox et Safari mobile**, dont les parcours connectés, Studio et Player. Les tests utilisent uniquement des comptes synthétiques à UUID, nettoyés en fin de parcours, sans envoyer d’e-mail. Le contrôle des 26 bundles JavaScript client ne trouve aucune des clés serveur configurées ; somme gzip toutes routes : 403,5 Kio, hors HTML/données et médias.

La [CI du code `7b1474f`](https://github.com/Itoshuga/Unsent/actions/runs/46851123415) est **entièrement verte** : contrôles de code, build, 135 tests unitaires, trois gardes, trois suites API/Storage et **48 E2E Chromium, Firefox, WebKit desktop et mobile**. Le contrôle administratif en lecture seule après cette CI et la recette locale confirme **zéro compte synthétique restant**, sans afficher de données de compte.

La prévisualisation 3100 est arrêtée et sa copie d’environnement supprimée. Le serveur utilisateur répond HTTP 200 sur localhost et 127.0.0.1. Les médias sont livrés par `0e4f415`, l’interface et les tests par `7b1474f`, poussés sur main, branche distante par défaut confirmée. `AGENTS.md` est inchangé. Le commit de clôture ajoute uniquement le bilan et ses captures ; la prochaine phase attend une nouvelle demande du propriétaire.
