# ADR 0003 — Progression transactionnelle et releases immuables

Date : 1 décembre 2026. Statut : proposé.

## Contexte

La progression doit survivre à la fermeture, éviter les doublons et reprendre après synchronisation sur un autre appareil. Modifier un brouillon ne doit pas altérer une partie commencée. Deux appareils hors connexion peuvent prendre des décisions incompatibles.

## Décision proposée

Journal local par événement et projections modifiées dans une même transaction IndexedDB ; outbox, accusés idempotents et contrôle optimiste du head distant. Un conflit conserve les deux branches et exige un choix explicite, avec possibilité de partie distincte. Checkpoints périodiques, pas de réécriture complète à chaque message.

Publication d’une copie immuable de chaque scène et des variantes média retenues, avec manifeste et hashes. Une partie est fixée à sa release ; les chapitres additionnels passent par continuations stables et migration contrôlée.

## Alternatives et conséquences

`localStorage` synchrone et blob complet à chaque message ne conviennent pas aux historiques volumineux et écritures atomiques multi-projections. Sauvegarde distante seule fragile hors connexion ; dernière écriture gagnante destructrice de choix ; fusion CRDT non suffisante pour deux embranchements incompatibles. Référencer un brouillon vivant depuis une partie détruirait la reproductibilité. Ces alternatives sont écartées.

Le coût accepté est la gestion explicite de la file, des migrations, des conflits et de la rétention. Un stockage de navigateur peut être effacé ; seule une synchronisation acquittée permet la reprise distante annoncée. Le traitement des fichiers utilise une préparation privée puis une transaction de publication, sans supposer de transaction distribuée.

Réévaluation des tailles de lots/checkpoints après mesures ; maintien du refus des conflits silencieux. Références : [persistance](../PERSISTENCE.md), [publication](../PUBLICATION.md), [modèle de données](../DATABASE.md).
