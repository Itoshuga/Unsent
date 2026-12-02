# Inventaire préliminaire des licences

Consultation : 1 décembre 2026. Le tableau initial ci-dessous décrit les choix de phase 0. **Les dépendances de phase 1 sont désormais installées et verrouillées** ; leur inventaire effectif est précisé à la fin du document. Aucune licence n’est attribuée au code original du projet par ce fichier.

| Candidat | Licence déclarée et source officielle | Statut |
| --- | --- | --- |
| Next.js | [MIT](https://github.com/vercel/next.js/blob/canary/license.md) | Retenu sous réserve de vérification du paquet figé |
| React / React DOM | [MIT](https://github.com/react/react/blob/main/LICENSE) | Retenus |
| TypeScript | [Apache-2.0](https://github.com/microsoft/TypeScript/blob/main/LICENSE.txt) | Retenu |
| Tailwind CSS | [MIT](https://github.com/tailwindlabs/tailwindcss/blob/main/LICENSE) | Retenu ; aucun produit Tailwind Plus inclus |
| React Flow | [MIT](https://github.com/xyflow/xyflow/blob/main/LICENSE) | Retenu ; exemples/offres Pro hors périmètre |
| Zustand | [MIT](https://raw.githubusercontent.com/pmndrs/zustand/main/LICENSE) | Ajout différé |
| Motion | [MIT](https://raw.githubusercontent.com/motiondivision/motion/main/LICENSE.md) | Ajout conditionnel ; produits payants exclus |
| Lucide | [ISC, avec notices MIT de certaines icônes héritées](https://lucide.dev/license) | Conserver les deux notices pertinentes |
| Supabase JS | [MIT](https://github.com/supabase/supabase-js/blob/master/LICENSE) | Retenu |
| Supabase SSR | [MIT](https://github.com/supabase/ssr/blob/main/LICENSE) | Retenu |
| PostgreSQL | [PostgreSQL License](https://www.postgresql.org/about/licence/) | Moteur retenu |
| Zod | [MIT](https://raw.githubusercontent.com/colinhacks/zod/main/LICENSE) | Retenu |
| idb | [ISC](https://raw.githubusercontent.com/jakearchibald/idb/main/LICENSE) | Retenu |
| Vitest | [MIT](https://raw.githubusercontent.com/vitest-dev/vitest/main/LICENSE) | Retenu |
| Testing Library React | [MIT](https://raw.githubusercontent.com/testing-library/react-testing-library/main/LICENSE) | Retenu |
| Playwright | [Apache-2.0](https://raw.githubusercontent.com/microsoft/playwright/main/LICENSE) | Retenu |
| ESLint | [MIT](https://raw.githubusercontent.com/eslint/eslint/main/LICENSE) | Retenu |
| Prettier | [MIT](https://raw.githubusercontent.com/prettier/prettier/main/LICENSE) | Retenu |
| Polices, musique, voix, images, logos | Aucun actif sélectionné | Système typographique natif au premier socle |

Les licences permissives ci-dessus motivent la compatibilité commerciale envisagée, sous réserve de respecter leurs conditions et celles des composants embarqués. Les obligations du SDK ne couvrent pas les conditions contractuelles d’hébergement Supabase, de l’hébergeur Next, ni les licences des navigateurs téléchargés pour Playwright. Leur revue accompagne le choix d’offre et l’inventaire transitif.

## Procédure à l’introduction d’un actif

Pour chaque dépendance directe et transitive : nom, version exacte, URL/tag ou hash de source, licence SPDX, notices/attributions, usage, modifications et date de revue. Garder les textes et notices requis dans l’artefact distribué. Vérifier particulièrement les dépendances d’outillage et les binaires embarqués ; l’inventaire sera généré depuis le lockfile puis revu, jamais inféré de la seule licence du package parent.

Pour un média : identifiant stable, auteur et provenance, preuve d’autorisation ou licence, droit d’usage commercial, droit de modification, attribution requise, restrictions et usages dans les versions. Pas d’actif temporaire sans identification explicite. Les médias téléversés par les créateurs exigent attestation de droits, signalement et retrait ; la plateforme ne s’approprie pas automatiquement ces droits.

Les textes de licences complets et attributions seront ajoutés lorsque les actifs correspondants seront effectivement intégrés. Le choix de licence du code original, du nom commercial et des conditions accordées aux créations des utilisateurs nécessite une décision du propriétaire avant diffusion.

## Inventaire effectif de phase 1

[dependency-inventory.json](dependency-inventory.json), généré par `npm run licenses` à partir du lockfile : 366 entrées, incluant variantes optionnelles de plateformes non installées sur cette machine. Chaque entrée porte nom, version, licence déclarée, usage de développement/optionnel, URL d’artefact et intégrité. Aucun identifiant de licence manquant ; cela ne dispense pas de la revue des notices et conditions de redistribution.

La majorité utilise MIT, Apache-2.0, ISC ou BSD. Trois groupes demandent une attention particulière lors de la préparation des artefacts distribués :

- Les variantes natives `@img/sharp-libvips-*` et certains bundles Sharp déclarent LGPL-3.0-or-later, seule ou combinée à Apache/MIT. Elles proviennent de la chaîne d’optimisation d’images de Next. Les licences et sources de la version embarquée devront accompagner toute redistribution correspondante ; elles ne sont pas des médias téléchargés pour le jeu. Sources techniques : [Sharp](https://sharp.pixelplumbing.com/), [sources des binaires libvips](https://github.com/lovell/sharp-libvips).

Phase 3 : Sharp **0.35.6**, déjà verrouillé transitivement, devient une dépendance directe exacte pour décoder/normaliser les images privées et générer les miniatures côté serveur. Son code déclare Apache-2.0 ; les notices natives ci-dessus restent applicables. Aucune nouvelle version ni ressource tierce n’est introduite par cette promotion. L’inventaire contient toujours 366 paquets ; les indicateurs optionnels de Sharp et de ses dépendances requises sont actualisés. Les images des auteurs exigent une déclaration de droits et ne sont jamais présentées comme automatiquement licenciées par le moteur.
- Lightning CSS et ses variantes natives déclarent MPL-2.0 et sont utilisés dans l’outillage CSS. Ne pas supprimer leurs notices ni oublier la revue d’un éventuel code modifié lors de la distribution. Source : [licence officielle](https://github.com/parcel-bundler/lightningcss/blob/master/LICENSE).
- `caniuse-lite` déclare CC-BY-4.0 pour ses données de compatibilité. Conserver l’attribution de ces données si elles sont redistribuées. Source : [licence officielle](https://github.com/browserslist/caniuse-lite/blob/main/LICENSE).

Aucun média, police ou son tiers ajouté ; le symbole typographique et les styles sont propres au projet, la police est système. Les SDK et outils restent dans leurs licences déclarées, dont `server-only` MIT et les plugins ESLint MIT. Les fichiers `node_modules`, binaires, bases et sorties de build ne sont pas versionnés ni déployés dans cette mission. La préparation des notices exhaustives d’un binaire/appareil distribué reste une condition de diffusion, distincte du push du code source et du lockfile.

### Logo fourni par le propriétaire

`public/brand/unseen.svg` provient du fichier Unseen.svg transmis par le propriétaire le 1 décembre 2026, avec demande explicite d’intégration au projet. Les tracés sont repris dans `BrandMark`. Aucune licence tierce n’est inventée ; l’autorisation d’intégration ne remplace pas la vérification des droits par le propriétaire avant diffusion commerciale.

### Studio — phase 4

`@xyflow/react` **13.0.3** (MIT), version exacte, est ajouté pour représenter le canvas. Ses contraintes Node ≥20 / React ≥18 couvrent Node 24 et React 19 du projet ; les signatures v13 et la couche CSS sont vérifiées dans la documentation officielle. Aucun composant Pro. Les nouvelles transitives incluent `@xyflow/system` (MIT), `zustand` (MIT), `classcat` (MIT) et `react-compiler-runtime` (MIT). Zustand reste une transitive de React Flow, sans second store métier. L’inventaire passe à **386 paquets verrouillés, aucun identifiant de licence manquant**.

## Ressources ajoutées en phase 5

Le son de notification est synthétisé par le code du projet avec Web Audio, sans fichier audio tiers ni bibliothèque supplémentaire. Les captures de recette du Player utilisent une histoire originale synthétique et une image unie générée pour les tests ; elles ne présentent pas une œuvre communautaire publiée. Aucune dépendance ou police nouvelle n’est ajoutée ; l’inventaire npm verrouillé reste inchangé.

### Vidéo d’accueil fournie par le propriétaire

Le 2 décembre 2026, le propriétaire a transmis `7280532-uhd_3840_2160_25fps.mp4` avec demande explicite d’intégration en fond du hero. Source : 3840 × 2160, 25 images/s, 19,32 secondes ; SHA-256 `dd74d9af964dba06e4954a1e0a4e676a9d71afb2ecaeebfcfc500922c4a252a5`. Aucun auteur, site de stock ou régime de licence tiers n’est inféré du nom du fichier. Comme pour le logo, l’autorisation d’intégration est explicite ; les justificatifs de droits et d’attribution pour la diffusion commerciale restent à rattacher à cet inventaire.

Trois dérivés sont versionnés dans `public/media/`, sans l’original ni les fichiers intermédiaires :

| Actif | Traitement | SHA-256 |
| --- | --- | --- |
| `intro-desktop.mp4` | H.264, 1920 × 1080, 25 images/s, cible 1,2 Mbit/s, piste vidéo seule, démarrage progressif | `c65a88c53a0b41e15f047dc9ccf5d5c76d6bce7d601ee8b1fcd3e2134d318309` |
| `intro-mobile.mp4` | H.264, 1280 × 720, 25 images/s, cible 650 kbit/s, piste vidéo seule, démarrage progressif | `99545acd30ebd7928b27ec1bb02cf25255c72de09c59979f4fc2490cd8f1a10a` |
| `intro-still.webp` | Image du dérivé desktop à 19,24 s, 1920 × 1080, qualité WebP 88 | `4eaea566f72500f53ce5a57d0d1166c7ffed5fa6fe734c5c5bed52f8e4af7213` |

Le transcodage a été effectué avec AVFoundation fourni par macOS ; aucune dépendance d’exécution supplémentaire n’a été installée. Les séquences d’illustration du téléphone et du Studio sont des compositions HTML/CSS/SVG originales, explicitement présentées comme des exemples et sans ressources provenant d’un autre jeu.
