# Audit initial du dépôt

Date : 1 décembre 2026. Périmètre : copie de travail locale, inspection récursive incluant fichiers cachés, hors métadonnées internes de `.git`.

## Constat vérifié avant intervention

| Élément | État observé | Conséquence |
| --- | --- | --- |
| Fichiers et dossiers de projet | Uniquement `AGENTS.md`, 1 856 lignes, 47 sections | Projet vide sur le plan applicatif |
| Code et architecture exécutables | Absents | Aucun existant à migrer ni fonctionnalité à préserver |
| Manifeste, lockfile, dépendances | Absents | Pas d’installation ni de compatibilité effective à auditer |
| Configurations, tests, CI, déploiement | Absents | Aucun lint, build ou test applicatif disponible |
| Documentation | Vision officielle dans `AGENTS.md` | Référence conservée intégralement |
| Ressources, polices, médias et licences associées | Absents | Aucun actif tiers intégré |
| Base de données, schéma et migrations | Absents | Modèle proposé uniquement dans la documentation |
| Git | Dépôt initialisé, branche initiale `main`, aucun commit ; `AGENTS.md` non suivi | Création d’un historique documentaire initial |
| Remote | `origin` configuré ; suivi `origin/main` signalé absent localement | L’état réel du serveur n’est pas établi ; aucun fetch/push réalisé |
| Identité Git | Identité d’auteur effective disponible | Respect de l’identité existante, sans reconfiguration |

Les métadonnées Git ne constituent pas des fichiers applicatifs. L’absence de référence locale distante ne prouve pas que le dépôt distant est vide ou supprimé.

## Méthode et limites

Inventaire avec `rg --files --hidden` puis parcours du système de fichiers, lecture de l’intégralité d’`AGENTS.md`, inspection de `git status`, références, remote et identité effective. Aucun secret ni contenu de configuration privée reproduit dans ce dossier.

Empreinte SHA-256 initiale d’`AGENTS.md` :

```text
feb423929faaf658407520c460802e75c13d769db9d830f7f5a8b9cd89de24bd
```

Les documentations officielles sont consultées en ligne pour les choix de stack. L’accès direct au registre npm depuis le shell échoue par résolution DNS dans cet environnement ; aucune métadonnée npm ne sera présentée comme vérifiée par ce canal. Les versions exactes publiées, dépendances transitives et vulnérabilités devront être vérifiées avant installation en phase 1.

## Intervention autorisée en phase 0

Produire des documents, exemples de contrats dans ces documents et décisions d’architecture. Versionner la vision fournie sans la modifier et les livrables par ensembles cohérents sur `codex/preproduction-architecture`.

Ne créer ni application, ni installation de dépendances, ni fichiers d’implémentation, ni projet distant, ni base distante, ni déploiement. Les futures arborescences et interfaces décrites restent des propositions jusqu’à validation.
