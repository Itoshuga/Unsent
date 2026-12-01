# Risques et incertitudes de préproduction

Statut : analyse qualitative, non mesure d’incident. Probabilité et impact sont estimés pour guider les premières preuves techniques. Le responsable par défaut est le développeur chargé du domaine ; les arbitrages produit, ressources et diffusion reviennent au propriétaire du projet.

| Risque | Probabilité / impact | Prévention et preuve attendue | Phase de traitement |
| --- | --- | --- | --- |
| Périmètre trop large pour une petite équipe | Haute / critique | Première tranche privée bornée ; validation à chaque phase ; pas de catalogue de blocs complet immédiatement | Dès phase 0, revue continue |
| Perte ou duplication de progression | Moyenne / critique | Transaction événement/état/outbox, identifiants stables, crash tests et restauration | Fondations 1, moteur 2, recette complète 6 |
| Conflits de choix entre appareils | Haute / forte | Head attendu, reçus idempotents, conservation des branches ; pas de fusion silencieuse | 6 |
| Release ou média modifié sous une partie | Moyenne / critique | Copie immuable, variantes retenues, hashes et test de publication concurrente | 3 puis 6 |
| Fuite de brouillon ou partie privée | Moyenne / critique | RLS et Storage privés, tests A/B, aucune clé privilégiée client, pas de cache SSR partagé | Dès 1, revue 6/10 |
| Éviction IndexedDB, quota ou mode privé | Moyenne / forte | Test de capacité, demande de persistance, erreur visible, sync et export ; aucune garantie absolue locale | 1 et 6 |
| Régression Safari/iOS, audio bloqué | Haute / forte | Geste utilisateur, formats réellement lus, appareils physiques et suspension/reprise | 5 puis 9 |
| Studio difficile sur mobile ou au clavier | Haute / forte | Séquence comme mode principal mobile, formulaires de connexion, tests utilisateurs et aides techniques | Dès 1, preuves 4/9 |
| Graphes et longues conversations trop coûteux | Moyenne / forte | Chargement par scène, pagination, sélecteurs ciblés ; profiler aux budgets convenus | 2, 4, 5 |
| Format trop rigide ou migrations dangereuses | Moyenne / forte | Versions séparées, IDs stables, fixtures historiques, migration sur copie, ancienne release conservée | 2 puis 6 |
| Dette d’un double moteur aperçu/jeu | Moyenne / forte | Unique runtime et trace identique, registre UI séparé | 2 et 5 |
| Coûts médias et journal sous-estimés | Haute / forte | Mesurer écritures/egress, lots et checkpoints ; définir rétention et budget avant public | 3/6/10 |
| Choix de versions non compatibles | Moyenne / forte | Métadonnées publiées vérifiées avant installation, lockfile, build et tests ; aucun override forcé | 1 et à chaque ajout |
| Contenu abusif, droits non établis | Haute / critique à l’ouverture | Alpha privée, licences et provenance, retrait/signalement/modération opérationnels avant public | 3, 7 en recette, 10 avant public |
| Dépendance au fournisseur / panne | Moyenne / forte | Migrations SQL, formats exportables, adaptateurs ; test de restauration et inventaire Storage | 1 puis 10 |
| Manque d’identité malgré une base technique solide | Moyenne / forte | Direction artistique et narration originales, recette éditoriale ; prévoir temps de finition/audio | 4–10 |
| Ressources humaines ou calendrier insuffisants | Haute / forte | Estimations en effort avec marge, jalons de démonstration ; réestimer après chaque phase | Chaque validation |

## Volumes et soutenabilité

Scénario de dimensionnement, **pas une prévision de trafic ni un tarif** : 100 joueurs actifs/jour × 300 événements × 1 Kio ≈29 Mio de journal brut/jour, avant index, réplication et sauvegardes. Trois checkpoints de 40 Kio par session ajoutent ≈12 Mio/jour. Avec 5 Mio de médias consultés par joueur, le trafic média atteint ≈500 Mio/jour avant cache. Multiplier les joueurs par 100 multiplie ces volumes par 100 si les usages restent identiques.

Le stockage des anciennes releases, variantes d’images, vocaux et sauvegardes de sinistre doit être compté en plus. La sync par lots réduit les allers-retours mais ne supprime pas le volume conservé. Ne jamais écrire un snapshot complet par message. Surveiller volume journal/jour, taille des checkpoints, nombre de requêtes et octets médias réellement servis ; décider ensuite rétention et quotas techniques transparents.

Budget mensuel, nombre de testeurs, plafonds d’upload, limites d’infrastructure et équipe ne sont pas fournis. Le choix d’une offre Supabase/hébergeur et le coût complet resteront à chiffrer avant engagement, à partir de prix vérifiés à cette date. Aucun achat ni création de service distant n’est nécessaire à la phase 0.

## Preuves à obtenir tôt, sans les coder pendant la préproduction

En phase 1 : chaîne de versions/build éprouvée, Auth SSR et politiques testées en local, transaction IndexedDB interrompue sans corruption. En phase 2 : scénario de référence déterministe et reprise d’attente. En phase 4 : cinquante messages rédigés sans placement répétitif, clavier/mobile utilisables. En phase 6 : publication concurrente, réponse de sync perdue et divergence de deux appareils sans perte.

Si une preuve échoue, traiter la cause puis réviser l’ADR concerné avant d’empiler de nouvelles fonctionnalités. Un besoin de worker, de file de traitement média ou de bibliothèque de layout doit découler d’une mesure ; un abandon des invariants de progression, sécurité ou indépendance du moteur n’est pas une optimisation acceptable.
