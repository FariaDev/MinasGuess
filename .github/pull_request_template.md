## O que mudou

<!-- 1–5 bullets factuais -->

## Como validou

- [ ] `npm run typecheck` / `npm run lint` (se código)
- [ ] `npm run test:run` (se regras/UI/persistência)
- [ ] Subset E2E ou `npm run qa:local` (se fluxo de jogo)
- [ ] `npm run network:check` / `npm run offline:check` (se assets, chunks, SW ou entrega de imagens)
- [ ] Só docs — sem gate de app

## Ownership

- [ ] Expliquei a mudança ao Lucas (comportamento, arquivos, fluxo, testes) — se mudança de comportamento

## Escopo

Confirme que **não** reabre por iniciativa própria:

- Maps / backend / contas / ranking global / paridade Construct
- Redesign visual amplo, logo nova, Home lobby, “Jogar agora” começando Clássico
- Jornada pós-partida (recorte do Pablo) sem pedido explícito
- Edição manual de `src/content/generated/`, `public/content/images/`, `public/audio/`
