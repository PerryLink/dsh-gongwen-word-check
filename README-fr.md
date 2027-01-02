# dsh-gongwen-word-check

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Plugin local hors ligne en lecture seule

## Aperçu

`dsh-gongwen-word-check` est un plugin DeepSeek Harness (DSH) local, hors ligne et en lecture seule destiné aux secrétariats, rédacteurs et relecteurs de documents officiels. Il lit un ou plusieurs registres documentaires (JSON, YAML, CSV ou TSV) et applique le jeu de règles `rules/gongwen-word-check.yaml` (`GW-001`–`GW-007`) ligne par ligne pour signaler les écarts sur le numéro de document, la date d'émission, le type de document, le destinataire principal, la longueur du titre, les doublons et les marqueurs de modèle restants.

![Carte outil dsh-gongwen-word-check](docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png)

## Démarrage rapide

1. Installer le plugin :

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

2. L'activer dans votre patch de profil (utilise `rules/gongwen-word-check.yaml` par défaut) :

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
```

3. Vérifier l'enregistrement et exécuter l'exemple fourni (lancez `pnpm run build` au préalable depuis les sources) :

```sh
dsh --profile <name> --dump-config | grep 'dsh-gongwen-word-check'
node samples/quickstart/run.mjs
```

L'exemple `samples/quickstart/input/GW-001-unsafe.json` renvoie `gongwen_word_check: 1 issue(s) — error 0, warn 1, info 0` et `skipped: 1`. Désinstallation : `dsh plugin --profile <name> remove dsh-gongwen-word-check`. Depuis Excel ou WPS, exportez en **CSV UTF-8**.

## Capacités principales

- **Audit de registre en 7 règles piloté par données** : Contrôle les crochets hexagonaux (`GW-001`), la date d'émission (`GW-002`), la liste des types de documents (`GW-003`), le destinataire principal (`GW-004`), la longueur du titre (`GW-005`), les doublons intra et inter-fichiers (`GW-006`) et les marqueurs de modèle (`GW-007`).
- **Lecture multiformat sans modification** : Accepte JSON, YAML, CSV et TSV via `file`, `files` ou `material` sans altérer les fichiers sources.
- **Omissions explicites et garde de citations** : `GW-003` est livré avec `docKinds` vide et se déclare dans `skipped` tant qu'il n'est pas configuré ; le chargement vérifie les citations et le plafond de sévérité (`warn` / `info`).
- **Carte Web UI et skill** : Fournit une carte Web dédiée (`./client`), la skill `gongwen-word-check` et la commande `/gongwen`.

## Fonctionnement

Le plugin exécute une correspondance déterministe en mémoire et retourne `issues`, `skipped`, `clean`, `execution` et `warnings` structurés, avec rendu Markdown ou export SARIF en option.

![Diagramme de flux dsh-gongwen-word-check](docs/assets/dsh-gongwen-word-check-flow-v5-light.svg)

## Commandes, outils et interface

- **Outil** : `gongwen_word_check` (`file`, `files`, `material` ; détails dans [docs/configuration.md](docs/configuration.md)).
- **Skill et commande** : Enregistre `gongwen-word-check` et `/gongwen` dans les profils compatibles.
- **UI** : Carte Web via `./client` ; notes complémentaires dans [docs/DETAIL.md](docs/DETAIL.md).

## Configuration

Les clés principales sont `rulesFile`, `disabledRules`, `onlyRules`, `docKinds`, `maxTitleLength`, `placeholderTerms` et `maxMaterialBytes`. Voir [docs/configuration.md](docs/configuration.md) pour le schéma complet.

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
      config:
        docKinds: [通知, 请示, 批复, 报告, 函, 纪要]
        maxTitleLength: 60
```

## Limites de sécurité, permissions et limitations connues

- **Permissions** : Plugin ESM local en lecture seule (`network: false`, `writes: []`), sans réseau ni écriture disque.
- **Périmètre** : Vérifie uniquement les champs texte du registre, jamais la mise en page physique (polices, marges, cachets) ni la ponctuation ; les résultats assistent la relecture humaine.
- **Valeurs locales par défaut** : La limite de 60 caractères de `GW-005` est un défaut local et non une exigence GB/T 9704-2012 ; `GW-007` exclut volontairement `某` pour éviter les faux positifs sur les titres anonymisés.

## Compatibilité

- **Hôte et runtime** : DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`, Node.js `^24.22.3 || >=26.13.1` et `pnpm@11.28.5`.
- **Matrice** : Voir [docs/compatibility.md](docs/compatibility.md) et [CHANGELOG.md](CHANGELOG.md).

## Extensions et usage avancé

- **Règles personnalisées** : Copiez `rules/gongwen-word-check.yaml` et pointez `rulesFile` vers votre fichier YAML.
- **Déduplication multi-fichiers et CI** : Passez plusieurs registres via `files` pour `GW-006` ou exportez en SARIF pour la CI.

## FAQ

**Pourquoi une date en chiffres chinois déclenche-t-elle un avertissement ?**
`GW-002` suit GB/T 9704-2012 7.3.5.4 et analyse les dates en chiffres arabes (`2026-03-15`, etc.). Normalisez le format ou désactivez la règle via `disabledRules`.

**`GW-003` réussit-il silencieusement si `docKinds` est vide ?**
Non. Il apparaît explicitement dans `skipped` avec la raison.

**Peut-on fournir directement un fichier Excel ou Word ?**
L'outil lit directement JSON, YAML, CSV et TSV ; exportez d'abord Excel/Word en CSV/TSV UTF-8.

## Écosystème et interopérabilité

Membre de la famille de plugins DeepSeek Harness de PerryLink, complémentaire à `dsh-gongwen-flow-check`. Catalogue complet dans [docs/family.md](docs/family.md).

## Développement et licence

```sh
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` exécute la vérification des types, les tests unitaires, `check:client`, `check:citations`, la synchronisation des README, l'auto-suffisance et le lockfile. Licence [Apache-2.0](LICENSE).
