# Direction artistique et design system initial

Statut : direction retenue pour le socle de phase 1 ; tokens et premiers composants accessibles implémentés. Le premier Studio est réalisé en phase 4 ; le premier Player privé est intégré en phase 5. Direction : typographie lisible, surfaces claires végétales/graphite, accent vert et composition éditoriale. Le contenu narratif et les outils d’écriture priment sur les effets décoratifs.

Le Studio privilégie la précision et la densité maîtrisée, le Player la présence et le rythme, la Community la découverte par couvertures et textes. Les composants, conventions d’état et tokens restent communs ; le téléphone n’imite pas une interface de marque existante.

## Tokens de couleur proposés

| Rôle sémantique | Sombre | Clair |
| --- | --- | --- |
| `background` | `#101315` | `#F3F5EF` |
| `surface` | `#191D21` | `#FCFDF9` |
| `text.primary` | `#F3EFE7` | `#202825` |
| `text.secondary` | `#B3B8B8` | `#59665E` |
| `accent` / focus | `#B8E889` | `#386B34` |
| `on.accent` | `#172014` | `#FFFDF8` |
| `separator.subtle` | `#354038` | `#D6DBD1` |
| `danger.text` | `#EF9B93` | `#A12F2B` |
| `warning.text` | `#E9C36F` | `#795400` |
| `info.text` | `#93B7E5` | `#245C91` |

Les séparateurs subtils ne constituent pas seuls une limite de contrôle. Les boutons/champs ont un contour ou fond distinct avec contraste vérifié, plus libellé/forme. Le succès associe icône et texte, pas seulement le vert. Les auteurs choisissent des thèmes bornés à tokens sémantiques ; toute couleur de conversation personnalisée est corrigée ou signalée si le texte n’est pas lisible.

Calcul sRGB recalculé après intégration du logo et ajustement des surfaces, sur les combinaisons implémentées : texte primaire/surface 14,78:1 sombre et 14,77:1 clair ; secondaire/surface 8,45:1 et 5,90:1 ; texte sur accent 11,92:1 et 6,22:1. Les ratios ne certifient pas des composants encore inexistants. Cible : WCAG 2.2 AA, texte normal ≥4,5:1 et grands textes/éléments non textuels concernés ≥3:1 ; recette clavier et aides techniques requise. Source : [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Typographie, échelle et surfaces

Le pied de page commun aux pages de présentation, de compte, de communauté et de gestion des histoires propose deux groupes de liens et un retour en haut de page. Les destinations suivent la langue et la session. Sur mobile, les deux groupes passent sous la signature Unsent. Le Studio et les lecteurs de brouillons et de versions publiées conservent leur interface plein écran.

Dans l’en-tête, le menu personnel porte le pseudonyme communautaire du membre ou, à défaut, le nom d’affichage de son compte. Il donne accès au compte, aux histoires et aux paramètres. Le compte regroupe l’identité et la déconnexion. Les paramètres distinguent le thème et le mouvement, propres à l’appareil, de l’emplacement de l’éditeur de blocs, enregistré avec le compte.

[Mon compte](reviews/account-2026-12/compte.png) · [Paramètres](reviews/account-2026-12/parametres.png) · [Menu du compte sur mobile](reviews/account-2026-12/menu-mobile.png)

[Footer sur ordinateur](reviews/footer-2026-12/desktop.png) · [Footer sur mobile](reviews/footer-2026-12/mobile.png)

Les pages de connexion et d’inscription regroupent le titre, les champs et l’action principale dans une colonne de lecture. Le lien de récupération accompagne le libellé du mot de passe. À partir de 832 px, une image fixe du film d’accueil occupe la seconde colonne. Sur petit écran, la place revient au formulaire. Après une demande d’inscription ou de récupération, la confirmation affiche l’adresse saisie et la marche à suivre.

[Connexion sur ordinateur](reviews/auth-2026-12/connexion-desktop.png) · [Inscription sur mobile](reviews/auth-2026-12/inscription-mobile.png)

Police système sans sérif (`system-ui`) au socle pour qualité native, temps de chargement et absence d’actif externe ; une police de marque pourra être choisie avec licence. Texte narratif et saisie mobile à 16 px minimum par défaut, interligne 1,5 ; métadonnées 14 px, UI dense 14–16 px, titres 20/28/36 px. Les très petits libellés ne portent aucune information indispensable. Toutes les tailles autorisent zoom et agrandissement.

Espacements sur base de 4 px : 4/8/12/16/24/32/48. Cibles tactiles visées de 44×44 px ; contrôles desktop plus compacts uniquement si usage précis et alternative tactile. Formulaires toujours avec étiquette visible ; placeholder non substitutif.

Rayons : 4 px pour contrôles denses, 8 px pour panneaux/dialogues, bulles 12–16 px avec silhouette propre au téléphone. Pas de pilule systématique ni de cartes imbriquées. Élévations : base sans ombre, un niveau pour panneau flottant, un pour dialogue ; les plans s’expriment par espacement, fond et ombre discrète. Z-index sémantiques `base/panel/menu/dialog/toast`, pas des nombres aléatoires.

Icônes Lucide 16/20/24 px, trait constant, libellé ou nom accessible ; les icônes de navigation essentielles restent compréhensibles sans survol. Symboles, marque et visuels du téléphone originaux à concevoir plus tard, sans recopie d’OS réel.

## Interactions et mouvement

États définis pour repos, survol, pression, focus visible, sélection, désactivation, chargement, erreur et succès. Focus de 2 px avec décalage, jamais retiré sans alternative. Désactivation explique la condition manquante si elle n’est pas évidente. La sélection du canvas associe contour et statut textuel.

Durées indicatives : 120–160 ms pour contrôle, 180–220 ms pour panneau, 200–280 ms pour transition narrative. Préférer opacité et translation légère ; pas de mouvement décoratif en boucle. `prefers-reduced-motion` et réglage interne réduisent/suppriment les mouvements sans changer les événements de l’histoire. Aucun clignotement nécessaire à la compréhension.

## États de contenu et composants à construire en phase 1

Tokens CSS et thèmes, bouton, bouton icône, lien, champ/textarea/select, checkbox/radio, dialogue, panneau/tiroir, onglets, message de statut et notification accessible. Construire uniquement les composants nécessaires aux écrans de fondation ; les primitives complexes peuvent justifier une dépendance accessible après revue, jamais tout un kit par défaut.

Chargement conserve la structure et annonce l’activité ; un état vide explique l’action utile ; une erreur conserve les saisies, indique le problème et propose une récupération ; un succès important reste consultable au-delà d’un toast temporaire. Aucune fausse couverture, note ou statistique pour remplir un écran vide.

Recette visuelle : thèmes clair/sombre, largeur 320 px jusqu’au grand desktop, zoom texte 200 %, navigation clavier et textes FR/EN longs. Les seuils de disposition sont ceux de [STUDIO.md](STUDIO.md) et [PLAYER.md](PLAYER.md). La validation artistique initiale n’équivaut pas à une identité commerciale définitive.

## Accueil et logo fourni

Le logo fourni par le propriétaire le 1 décembre 2026 est conservé dans `public/brand/unseen.svg`. Le composant `BrandMark` reprend ses deux tracés sans modification ; seul le cadrage retire les marges pour son insertion dans l’interface. Le symbole suit la couleur du texte en clair/sombre et apparaît dans l’en-tête et le visuel d’accueil. Le nom de travail Unsent est conservé ; le nom du fichier fourni ne constitue pas une demande de renommage.

L’accueil adopte de grands titres sans sérif, une chute en italique Georgia système, un aplat vert clair `#C3EC98` et une section graphite `#17241B`. Aucune police externe ni dépendance ajoutée. Le fragment de conversation est une illustration explicitement identifiée ; il ne simule ni histoire jouable ni notification réelle. Les paragraphes distinguent l’ambition du produit des fonctions actuellement disponibles.

L’identité est vérifiée côté serveur avec `auth.getUser()`, mutualisé pour la requête entre en-tête et page. Un membre connecté retrouve son espace et ses préférences ; les invitations à créer un compte disparaissent. Un visiteur déconnecté conserve les accès inscription et connexion. Aucun indicateur local ne prétend identifier un compte lorsque sa session n’est plus disponible.

Le favicon reprend les mêmes tracés sur un fond vert clair afin de rester identifiable sur les barres d’onglets claires/sombres. Le contrôle final des bundles client (18 fichiers JavaScript de production) n’y trouve aucune des clés média serveur configurées. La navigation de gestion passe en grille sur mobile pour garder toutes les sections visibles, sans défilement horizontal nécessaire.

## Outils du Studio

Les surfaces végétales et graphite ont des tokens dédiés dans `studio.css`, déclinés en clair/sombre. Les accents distinguent communication, logique, variables, rythme et fins. Bibliothèque, nœuds et cartes séquentielles partagent icônes et couleurs. Les petits écrans utilisent panneaux avec focus, séquence et rédacteur repliable ; les opérations de connexion disposent de formulaires équivalents au glisser. Les dimensions React Flow et sa couche CSS restent propres à l’adaptateur. Aucun média tiers supplémentaire.

## Smartphone de phase 5

Écran graphite, typographie claire et accent végétal, sans imitation de téléphone de marque ni indicateur matériel inventé. Sur ordinateur le cadre reste discret ; sur mobile il disparaît au profit de l’écran utile. Texte narratif à 16 px, option agrandie, choix natifs, focus visibles et mouvements réduits. Le son original est une synthèse courte facultative. Les listes et contacts utilisent les données d’auteur, avec états vides réels.

## Refonte de l’accueil — décembre 2026

Le hero devient un film plein cadre, avec la vidéo transmise par le propriétaire. Une lecture muette unique précède le titre centré et ses deux actions ; la dernière image réelle demeure ensuite en fond. Le cadrage utilise `object-fit: cover`, sans déformer le média. L’accent végétal et l’italique Georgia prolongent l’identité existante. Les images du téléphone et du Studio sont des illustrations originales, sans faux contrôles interactifs.

L’en-tête pose le logo à gauche, trois liens de présentation au centre sur grand écran et la langue, les préférences et le compte à droite. Sur écran compact, un menu natif donne accès aux mêmes destinations ; la connexion ou l’espace personnel reste visible. Sur les autres pages, l’en-tête conserve une surface de lecture ordinaire. Le Player et le Studio restent en plein écran.

La commande pause/reprise et le passage de l’introduction restent disponibles pendant le film. La reprise explicite relance la vidéo depuis son début. Le système de mouvements réduits, le réglage interne et l’économie de données évitent la lecture automatique et affichent directement le contenu final. Le blocage de l’autoplay, une erreur média ou JavaScript désactivé conservent les liens utiles. Aucun texte narratif essentiel ne dépend du visionnage.

Les sections sous le hero présentent successivement le principe du téléphone narratif, l’expérience de jeu, la création dans le Studio, les trois étapes de rédaction et l’état du projet. Les actions d’inscription disparaissent lorsque `auth.getUser()` confirme une session : accès aux histoires, aux préférences et à la création d’un brouillon. Aucune publication ou découverte communautaire n’est annoncée comme disponible. La provenance des dérivés vidéo figure dans [LICENSES.md](LICENSES.md).
## Communauté de phase 7

Le catalogue conserve les tokens existants : fond papier ou sombre, accent végétal, grands titres et police système sans sérif. Une grande phrase éditoriale précède recherche, filtres repliables et cartes de récits. Aucun nombre, couverture ou résultat fictif ne comble un état vide. Sans couverture, une initiale typographique est explicitement annoncée ; les vraies images passent par l’accès privé de leur release.

Les réglages séparent identité communautaire volontaire et présentation d’une version figée. La bibliothèque privilégie reprise, statut et préférences ; aucun pourcentage linéaire ne dévoile un récit ramifié. Les composants et CSS restent dans le domaine Community, avec des règles adaptées à 320 px, contrôles tactiles, retours d’erreur et confirmations annoncées. Les captures de recette sont référencées dans le [bilan de phase 7](PHASE_7_REVIEW.md).
