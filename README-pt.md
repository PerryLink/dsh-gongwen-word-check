# dsh-gongwen-word-check

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [हिन्दी](README-hi.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node `>=24.9.0 <25` · Plugin local offline somente leitura
<!-- automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **8,571** (2026-10-07 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-10-07:2026-12-21/dsh-gongwen-word-check); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

## Visão geral

`dsh-gongwen-word-check` é um plugin offline e somente leitura para DeepSeek Harness (DSH) voltado a secretários de escritório, redatores e revisores de documentos oficiais. Ele lê um ou mais registros de documentos oficiais (JSON, YAML, CSV ou TSV) e avalia cada linha com o conjunto de regras integrado `rules/gongwen-word-check.yaml` (`GW-001`–`GW-007`) para apontar divergências por linha e coluna em números de documento, datas de emissão, tipos documentais, destinatários principais, comprimento do título, números duplicados e marcadores de posição remanescentes.

![dsh-gongwen-word-check tool card screenshot](docs/assets/dsh-gongwen-word-check-tool-card-2026-12-13.png)

## Início rápido

1. Instale o plugin:

```sh
dsh plugin --profile <name> add dsh-gongwen-word-check
```

2. Ative-o no patch do seu perfil (os padrões usam `rules/gongwen-word-check.yaml` automaticamente):

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
```

3. Verifique o registro e execute o exemplo incluído (execute `pnpm run build` primeiro para gerar `lib/`):

```sh
dsh --profile <name> --dump-config | grep 'dsh-gongwen-word-check'
node samples/quickstart/run.mjs
```

Resumo de saída esperado: `gongwen_word_check: 1 issue(s) — error 0, warn 1, info 0` e `skipped: 1` (conforme `samples/quickstart/expected/result.json`). Desinstale com `dsh plugin --profile <name> remove dsh-gongwen-word-check`.

## Principais recursos

- **Auditoria de registros orientada a dados com 7 regras**: Verifica colchetes hexagonais em números de documento (`GW-001`), datas de emissão analisáveis (`GW-002`), tipos documentais configurados pela organização (`GW-003`), destinatários principais (`GW-004`), limite de comprimento do título (`GW-005`), números duplicados no mesmo registro ou entre arquivos (`GW-006`) e marcadores de posição de modelo (`GW-007`).
- **Ingestão somente leitura em múltiplos formatos**: Aceita JSON, YAML, CSV ou TSV via `file`, `files` ou `material` inline sem modificar os arquivos de origem, retornando `warnings` não fatais de análise junto aos achados.
- **Omissões explícitas e guardas de citação**: `GW-003` vem com uma lista vazia de tipos permitidos e se autorregistra em `skipped` em vez de passar silenciosamente; guardas de carregamento verificam cada citação de regra e limitam a severidade a `warn` ou `info`.
- **Superfície completa 0.3.x**: Inclui um cartão de ferramenta dedicado na Web UI (`./client`), além da skill `gongwen-word-check` e do comando `/gongwen` quando suportados pelo perfil ativo.

## Como funciona

O plugin executa correspondência puramente determinística em memória: após analisar as linhas do registro, avalia o conjunto de regras YAML versionado e retorna os campos estruturados `issues`, `skipped`, `clean`, `execution` e `warnings`, com renderização Markdown opcional (`output.render`) e exportação SARIF.

![dsh-gongwen-word-check boundary and flow diagram](docs/assets/dsh-gongwen-word-check-flow-v5-light.svg)

## Comandos, ferramentas e UI

- **Ferramenta**: `gongwen_word_check` (aceita `file`, `files` e `material`; tabelas completas de parâmetros e regras estão em [docs/configuration.md](docs/configuration.md)).
- **Skill e comando**: Registra a skill `gongwen-word-check` e o comando `/gongwen` em perfis que expõem skills/comandos; a ferramenta permanece chamável diretamente em perfis mínimos.
- **UI**: Fornece um cartão de ferramenta dedicado na Web UI via `./client`. Notas adicionais de arquitetura estão em [docs/DETAIL.md](docs/DETAIL.md).

## Configuração

As opções principais incluem `rulesFile`, `disabledRules`, `onlyRules`, `docKinds`, `maxTitleLength`, `placeholderTerms` e `maxMaterialBytes`. Consulte [docs/configuration.md](docs/configuration.md) para o esquema completo, catálogo de regras e referências normativas.

```yaml
- insert:
    - id: dsh-gongwen-word-check
      name: dsh-gongwen-word-check
      config:
        docKinds: [通知, 请示, 批复, 报告, 函, 纪要]
        maxTitleLength: 60
```

## Limites de segurança, permissões e limitações conhecidas

- **Permissões**: Plugin ESM puramente local e somente leitura (`network: false`, `writes: []`), sem tráfego de rede, chamadas a modelos ou gravação de arquivos.
- **Escopo da auditoria**: Inspeciona **apenas campos de texto do registro**, não o layout físico do documento (fontes, margens, posição do carimbo) nem normas de pontuação. Os resultados são listas factuais de divergências para revisores humanos, nunca decisões de conformidade.
- **Padrões locais**: O limite de 60 caracteres em `GW-005` é um padrão local e não uma exigência da GB/T 9704-2012; `GW-007` exclui intencionalmente o caractere `某` da lista padrão para evitar falsos positivos em títulos tarjados.

## Compatibilidade

- **Host e runtime**: DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0`, Node.js `>=24.9.0 <25` e `pnpm@11.7.0`.
- **Matriz e histórico**: Consulte [docs/compatibility.md](docs/compatibility.md) e [CHANGELOG.md](CHANGELOG.md).

## Extensões e uso avançado

- **Conjuntos de regras personalizados**: Copie `rules/gongwen-word-check.yaml` e aponte `rulesFile` para seu YAML personalizado para adaptar regras ou vocabulários sem alterar TypeScript.
- **Deduplicação entre arquivos e CI**: Passe vários registros via `files` para detectar números duplicados (`GW-006`) entre lotes ou exporte SARIF para pipelines automatizados de revisão.

## Perguntas frequentes

**Por que uma data em caracteres chineses como 「二〇二六年三月十五日」 gera um aviso?**
`GW-002` segue a cláusula 7.3.5.4 da GB/T 9704-2012 e analisa datas em algarismos arábicos (como `2026-03-15` ou `2026年3月15日`). Datas em caracteres chineses são reportadas como não analisáveis para que os revisores possam normalizá-las ou desativar a regra via `disabledRules`.

**`GW-003` passa silenciosamente se `docKinds` ficar vazio?**
Não. Quando `docKinds` está vazio, `GW-003` é registrado explicitamente em `skipped` com um motivo claro para que uma lista `issues` vazia nunca seja confundida com aprovação total.

**Posso passar arquivos Excel ou Word diretamente?**
A ferramenta lê JSON, YAML, CSV e TSV diretamente. Exporte primeiro as tabelas Excel/Word para CSV/TSV ou peça ao assistente para convertê-las no chat antes de chamar a ferramenta.

## Ecossistema e interoperabilidade

Parte da família de plugins DeepSeek Harness de [PerryLink](https://github.com/PerryLink), combinando naturalmente com `dsh-gongwen-flow-check` para verificações de fluxo de despacho. Veja todos os 99 plugins e status em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```sh
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` executa checagem de tipos, testes Vitest, validação de sintaxe do cliente (`check:client`), guardas de citação (`check:citations`), sincronização de README, verificação autocontida e checagem de desvio de lockfile. Licenciado sob [Apache-2.0](LICENSE).

<!-- automd:footer -->
