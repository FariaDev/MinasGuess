# MinasGuess Web Agent Guide

## Project status

Este repositório contém a aplicação React oficial e ativa do MinasGuess. A
implementação Construct 3 foi congelada no repositório privado
`FariaDev/MinasGuess-Construct-Archive` e não participa mais do build, testes ou
pipeline editorial.

## Student ownership and handoff

Lucas está entrando no segundo período de Engenharia de Software e estudou
formalmente principalmente C++. A aplicação foi construída com forte
assistência de IA. Implementações autorizadas devem seguir:

```text
implementar -> validar -> atualizar GUIA_DE_OWNERSHIP.md -> explicar
```

Antes de alterar comportamento, arquitetura, conteúdo ou interface, leia
`GUIA_DE_OWNERSHIP.md`. Depois da implementação, atualize as seções afetadas e
adicione uma entrada curta no registro contínuo.

## Architecture

- `src/game-core/`: reducer e regras determinísticas;
- `src/app/`: sessão, orquestração e efeitos;
- `src/screens/`: interface React;
- `src/content/`: schema e conteúdo gerado;
- `source/`: fontes editoriais próprias da web;
- `src/persistence/`: ranking e Carimbo de Viagem;
- `src/audio/`: adapter e manifesto de áudio;
- `scripts/`: geração e validação de conteúdo e áudio.

Não introduza dependências de caminhos externos ou do arquivo Construct.

## Validation

Depois de mudanças:

```bash
npm run content:check
npm run audio:check
npm run build
npm run lint
npm run test:run
```

Para o gate local completo:

```bash
npm run qa:local
```

Antes de publicação, siga `RELEASE_CHECKLIST.md`.

## Generated boundaries

Não edite manualmente:

- `src/content/generated/`;
- `public/content/images/`;
- `public/audio/`.

Altere `source/` ou `assets/audio-sources/` e execute o gerador correspondente.

## Scope and visual stability

Preserve o visual congelado da beta salvo pedido explícito. Não reabra Maps,
backend, contas, ranking global ou paridade Construct por iniciativa própria.
Preserve worktrees sujas e mudanças não relacionadas.
