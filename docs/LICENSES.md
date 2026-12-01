# Inventaire préliminaire des licences

Consultation : 1 décembre 2026. **Aucune dépendance ni ressource tierce n’est intégrée au dépôt en phase 0.** Ce tableau décrit les candidats et non un audit des artefacts distribués. Il ne donne pas de licence au code original du projet.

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
