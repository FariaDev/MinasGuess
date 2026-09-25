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
implementar -> validar -> explicar
```

Antes de alterar comportamento, arquitetura, conteúdo ou interface, confirme o
contexto nas seções "Estado vigente" e "Já rejeitado" deste arquivo. Depois de
validar, explique a mudança (comportamento, arquivos, fluxo, testes, riscos)
para transferir ownership.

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

No macOS, checks que iniciam o Chromium podem precisar ser executados fora do
sandbox do Codex. O sandbox Seatbelt pode bloquear o navegador com
`MachPortRendezvousServer: Permission denied`; isso é falha de ambiente, não
do teste. Solicite permissão elevada com o prefixo restrito do script (`npm run
qa:core` ou `npm run test:e2e`) e não desative o sandbox globalmente. O caso é
especialmente reproduzível nos dois workers usados para simular o CI.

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

## Estado vigente (lê isto antes de desenhar)

- Home é landing fotográfica. **Não lista** os quatro modos. “Jogar agora”
  (hero, fecho do manifesto, navbar Modos) abre `?screen=modes`. A pilha do
  hero preserva as quatro fotos do catálogo, troca a cada 4 s e pausa em hover,
  foco, aba oculta e movimento reduzido. O olho vetorial do Pablo **não** entra
  na Home: a pilha fotográfica é o único guia visual da abertura.
- Duas telas públicas próprias: “Nossa história” (`?screen=historia`) e
  “Santa Rita” (`?screen=santa-rita`) abrem pelo navbar, no desktop e no menu
  abaixo de 60 rem, e valem como rota direta copiável. A seção da Home só
  convida para a história; o texto integral e as fontes vivem na tela própria.
  A landing leve (`RootApp`, mostrada antes de o caderno carregar) precisa
  receber os mesmos handlers da Home: um handler ausente deixa o botão mudo.
- ModeSelection preserva o disco tátil com quatro tabs permanentes + **uma**
  ficha. A rosa dos ventos e a agulha do Pablo ocupam o centro do disco.
  Clássico vem pré-selecionado; o nome só inspeciona e o CTA começa ou abre o setup.
- Quiz: ficha tátil de palpite. Depois de responder, o h1 vira o nome da
  cidade, o painel declara explicitamente “Acertou”, “Errou” ou “Tempo
  esgotado” e informa a escolha e a resposta correta quando necessário. A
  curiosidade fica na foto. “Conhecer [cidade]” abre a transição turística
  oficial `entre-paradas`, em tela cheia, com motivo da visita, intenção de
  viagem, link oficial e progresso da rota. Ela só avança por ação explícita;
  na última rodada, segue para o Resultado. As experiências detalhadas ficam
  no Caderno, não dentro do cartão de resposta.
- Feedback de Fetimon/segredo é contextual, sem fila global: comprovante na
  foto para descoberta nova, microconfirmação para repetido, presente dentro
  da folha de dica. `CollectionNotice` saiu.
- Setups oficiais de Competição e Personalizado continuam. Em DEV,
  `?screen=modes&prototype=competition|custom&variant=…` abre o
  `setup-prototype` (não entra no bundle de produção).
- Resultado: o board oficial é o **Carimbo** (palco com selo e count-up, rota
  em casas, placar local). Ele roda depois da jornada do Pablo nas partidas
  solo; competição e preview explícito `?screen=result&preview=board` não usam
  a jornada. `?screen=result` sozinho só retoma um resultado real associado ao
  histórico da aba; sem snapshot válido, volta à Home. Em DEV,
  `?screen=result&prototype=board` ainda compara Folha /
  Carimbo / Rota (protótipo não entra no bundle de produção). Fanfarra do
  board dispara no Continuar da jornada (gesto), com o adapter primado no
  primeiro toque. Na rota do Resultado, cidades acertadas abrem o mesmo
  Caderno da Coleção, inclusive na prévia sem persistência; erros e rodadas
  sem resposta permanecem estáticos.
- Créditos oficiais permanecem. As prévias de Créditos foram descartadas. Os
  cem registros de imagem são agrupados por cidade, pesquisáveis por cidade,
  landmark, autor, título ou licença, e cada link de fonte tem nome acessível
  próprio. Processamento editorial é registrado em português na fonte.
- Coleção oficial segue a direção **Álbum**: os cinquenta carimbos vêm
  primeiro, cidades descobertas ganham fotografia e abrem o Caderno; depois
  vêm Fetimons, Segredos e Conquistas. Ela usa o progresso real, os filtros e
  “Seus dados”. Progresso e filtros permanecem visíveis durante o índice; no
  estado vazio, o CTA vem antes dos cinquenta carimbos. Cartões descobertos
  anunciam “Abrir caderno”, Fetimons são compactos e “Seus dados” começa
  recolhido. O Caderno editorial compacto é o mesmo da rota do Resultado:
  modal contido no desktop e folha em uma coluna no mobile. Legendas públicas
  usam o `landmark` editorial; títulos originais das fontes ficam em “Fontes”.
  Em DEV,
  `?screen=collection&prototype=page&variant=album|destaque|ritmos` mantém as
  três direções para comparação. Estado: `state=em-rota|vazio|avancado|real`
  (prévia sem gravar storage, salvo `real`).
- Carta Coringa: gravação aceita que a leitura de confirmação não conseguiu
  comprovar **nunca** vira carta disponível nem carimbo silencioso. A tela da
  Coleção mostra “Em conferência” (`unconfirmed`) e a próxima abertura ou
  refresh reconcilia o carimbo a partir da carta persistida. Gravação recusada
  relê o valor persistido depois de `discardPending` e adota o uso confirmado
  por outra aba em vez de repetir o progresso antigo.
- Share da **partida**: PNG + texto, sem nome de cidade. O arquivo **não** leva
  `url` separado (WhatsApp puxava a imagem OG).
- Share do **carimbo** (Caderno, cidade descoberta): nomeia **essa** cidade.
  Bloqueada continua sem nome e sem Caderno.
- Jornada pós-partida é do **Pablo** e usa o novo mapa fornecido pelo owner.
  Cada post focalizado espera toque/clique ou Enter/Espaço. Durante o percurso,
  outro toque acelera câmera e corda de 1× para 2× sem teleporte; o último post
  aplica a mesma aceleração à rolagem. “Pular animação” abre diretamente o
  Carimbo. Outro agente não enxuga nem redesenha este fluxo por iniciativa própria.
- Movimento: uma ação, no máximo um gesto expressivo. A pilha só se move na
  troca de foto; seleção e Quiz usam transições funcionais. Voltar da Coleção
  **não** pode reiniciar a jornada. Competição e preview explícito
  `?screen=result&preview=board` não usam a jornada.
- Logo / favicon / wordmark: navbar é o lockup em imagem (wordmark + queijim).
  Cores: `#DDA729`, `#24382F`, Folha na mesma família. Ícone MG único (GOAT):
  pino no app/Créditos, sem pino no favicon. OG permanece. Não inventar o resto.
- Offline/PWA: `public/sw.js` registra cache runtime **só em produção**.
  `npm run build` calcula automaticamente um fingerprint SHA-256 do template e
  dos assets sem hash (`brand`, `content/images`, `audio`, `fonts`,
  `collectibles`, `result-journey`) e grava o SW final em `dist/client/sw.js`.
  Não edite uma versão de cache manual no template; se o placeholder aparecer
  no artefato final, o build falha. Navegação é network-first com fallback ao
  shell.
- Coleção: filtro de carimbos Todas/Descobertas/Bloqueadas e seção “Seus dados”
  (export/import `.json` via `src/persistence/backup.ts`, UI em
  `Collection.tsx`, comando em `src/app/commands/progress-backup.ts`).
- Headers de cache e o beacon do Cloudflare Web Analytics vivem em
  `worker/index.ts`. O token vem da env `CF_ANALYTICS_TOKEN` do Worker; sem
  token, a tag placeholder sai do HTML servido. O placeholder entra no HTML só
  em build com `VITE_SITE_URL`.
- CI: `validate.yml` roda o qa completo incluindo o budget de bundle
  (`npm run budget`); `lighthouse.yml` é informativo (não bloqueia merge).
- SEO estático: `public/robots.txt`, `public/sitemap.xml` e JSON-LD no
  `index.html` apontam para `https://minasguess.com.br`. O hostname legado
  workers.dev permanece disponível somente para o redirecionamento permanente
  implementado no Worker.

### Já rejeitado — não reabrir

Home lobby / personalizar a Home / “Jogar agora” começando Clássico / tutorial
jogável / look-cues de foto na Home / placa na foto / cartaz / lista-cardápio
de modos / cards 2×2 de brochure na Home / mute / música / swap em massa de
igrejas e praças.

## Jornada (Pablo)

Arquivos: `src/screens/PostMatchJourney*.tsx`, `post-match-journey-*.ts`,
`public/result-journey/`. Voltar da Coleção **não** pode reiniciar a jornada.
Competição e preview explícito `?screen=result&preview=board` não usam a jornada.

## Registro 2026-08-27 — Integração seletiva do PR #15

- Home: manifesto e galeria de cinco rotas turísticas permanecem. O olho
  vetorial do Pablo não entra na Home oficial.
- Modos: rosa/agulha cardinal encaixada no disco tátil oficial, preservando as
  quatro tabs e a ficha única.
- Resultado: somente a jornada interativa e seus controles foram migrados. O
  `ResultCarimbo`, sua fanfarra, persistência, rota e cadernos continuam sendo
  a tela final oficial da 0.4.
- Assets: `mapa-sul-minas.png` substituído pela ilustração fornecida em
  2026-08-25; poses do mascote e demais recursos não mudaram.
- Validação local 2026-08-27: `content:check`, `audio:check`, `brand:check`,
  `lint`, `test:run` (58 arquivos / 362 testes), `build`, `sw:check`,
  `budget` (teto total 615 kB) e `test:e2e`.

## Registro 2026-08-28 — Transição turística oficial do Quiz

- O retorno da resposta passou a nomear o resultado sem ambiguidade e a caber
  no cartão inclusive em mobile e com nomes longos.
- A direção `entre-paradas` deixou de ser apenas experimento DEV e entrou no
  fluxo oficial de todas as rodadas. A URL DEV permanece somente como atalho
  de revisão visual sem persistência.
- A transição preserva o conteúdo turístico essencial e espera “Seguir para a
  próxima parada” ou “Ver resultado”; nenhuma passagem acontece por tempo.

## Registro 2026-08-29 — Ajustes finais de UX

- Dicas usadas preservam respiro e quebra segura dentro do cartão do Quiz.
- O logo da transição `entre-paradas` volta à Home. As intenções começam
  neutras e confirmam visualmente a escolha sem alterar o formato persistido.
- A instrução do mural do Pablo é uma legenda editorial, mantendo clique,
  teclado e aceleração. O Carimbo só celebra partidas concluídas com pontuação
  positiva.
- Na galeria da Home, foto e nome selecionam a rota; a seta diagonal e o duplo
  clique na foto exploram imediatamente, preservando o CTA principal.

## Registro 2026-08-30 — Rede, offline e publicação

- `network-policy` centraliza os estados normal/restrito; `image-delivery`
  escolhe a mesma variante para renderização, prefetch e pacote offline.
- Home e galeria adiam imagens fora do viewport. A auditoria de 31/08 passou a
  bloquear o SW somente no medidor para contar bytes reais: 644 kB normal e
  423 kB restrito, ainda dentro dos tetos de 650/450 kB.
- `OfflineMatchCoordinator` é a única interface para cotar, preparar, restaurar
  e consumir partidas offline. Sessões v2 são determinísticas, validadas contra
  o fingerprint do Service Worker e nunca caem silenciosamente em plano online.
- `offline-assets.json` é gerado pelo build a partir do manifesto Vite e bytes
  reais. O Service Worker valida cada URL antes de preparar o cache exato.
- No Resultado, acertos, erros e timeouts abrem informação da cidade. Apenas
  acertos liberam Caderno conquistado, carimbo e compartilhamento; os demais
  usam “Anotação de passagem”.
- A confirmação de fala rara deixou de expor o título interno do segredo e não
  usa estilo de botão.
- Release `1e33b52` publicada no Worker `minasguess-web` em 30/08/2026 após
  `qa:local` completo (417 unitários / 288 E2E).

## Registro 2026-08-31 — Tempo do CI

- O gate preserva 420 testes unitários, 288 E2E aprovados, 119 skips previstos,
  os cinco viewports Chromium e os contratos Firefox/WebKit.
- A matriz Chromium do CI é dividida em dois shards independentes de um worker,
  evitando disputar CPU dentro do runner. Localmente, a escolha automática de
  workers continua vigente.
- Build/unitários, Chromium e cross-browser rodam em jobs paralelos; o check
  obrigatório `Approved web application` apenas agrega os três resultados e
  falha se qualquer grupo não concluir com sucesso.
- Na prova local concorrente, a matriz E2E caiu de 12,2 min para 5,3 min sem
  mudar testes, projetos, retries ou comportamento do produto.
- No GitHub Actions, o run `33405156622` concluiu verde em aproximadamente 8
  minutos; o gate sequencial anterior (`33353931030`) levou 16m23. O shard mais
  longo terminou em 7m51, o core em 4m17 e Firefox/WebKit em 1m17.

## Registro 2026-08-31 — Home para Modos sem cascata de loading

- A primeira fotografia decodificada prepara núcleo, catálogo e ModeSelection
  em paralelo; hover, foco ou toque continuam podendo antecipar o mesmo pacote.
- Quando o pacote já está pronto, a Home entrega a ModeSelection resolvida ao
  App e evita o segundo Suspense. Em rede ainda carregando, a Home permanece
  estável durante a transição em vez de expor “Abrindo” e “Carregando”.
- `network:check` valida bytes reais com SW bloqueado, manifesto crítico 4/2
  JS/CSS, pacote preparado 14/5, ausência de fallback e Modos em até 250 ms.
- Validação local: 420 unitários, 288 E2E, Home 644/423 kB, Modos 102/94 ms e
  pacote offline 2,31/1,89 MB em normal/restrito.
- Commit `bae0357` publicado no Worker em 31/08/2026, Version ID
  `de63fbc5-ce8a-4058-a75b-e86d7cd89762`; produção confirmou Modos em 85 ms
  normal / 93 ms em 4G ruim e nenhum fallback visível.

## Registro 2026-09-06 — Polimento local autorizado

- O reducer confere deadlines absolutos antes de aceitar uma resposta, inclusive
  quando o clique chega antes do próximo tick. Trocar a fotografia não muda o
  prazo. O App só toca confirmação de resposta depois de o reducer aceitá-la.
- A passagem turística oficial vive em `src/screens/QuizTourismTransition.tsx`
  e seu CSS adjacente. O antigo caminho de protótipo mantém apenas a entrada
  de compatibilidade DEV. Passagem e folha de dicas contêm o foco e tornam o
  fundo `inert`; Escape na passagem não abandona a partida.
- `src/persistence/session-storage.ts` envolve o armazenamento do runtime:
  alterações que falham na gravação continuam disponíveis nesta aba e na
  exportação de emergência. O aviso aparece fora do Quiz cronometrado. A
  restauração normal continua transacional no armazenamento original.
- A ficha de Modos explicita as seis paradas e o tempo por parada, mantendo
  disco e ficha única. O roteiro em `PLAYTEST_PROTOCOL.md` está pronto; o
  playtest com 5–8 pessoas e aparelhos reais continua pendente.
- Mudanças locais, sem publicação. Validação automática e evidência de
  aparelhos reais devem continuar sendo registradas separadamente.

## Registro 2026-09-06 — Backup e consulta da Coleção

- Restaurar uma cópia substitui o progresso persistido e recarrega os caches
  dos repositórios via `runtime.resetPersistenceCaches()`. Não usar a leitura
  que mescla progresso para manter dados anteriores a uma restauração.
- A restauração encerra o resultado anterior e remove seu snapshot do histórico,
  mantendo a Coleção aberta para mostrar a confirmação. Ao voltar, abre a Home.
- A Coleção inspeciona o JSON sem gravar e exibe data, partidas e cidades antes
  da confirmação. Cópias acima de 5 MiB, datas inválidas e dados de viagem
  incompatíveis são recusados. A aplicação bloqueia cliques duplicados e
  informa o resultado de exportação e restauração.
- Buscar no Passaporte só considera nomes já descobertos; acentos e caixa
  não alteram a comparação. Limpar a busca preserva o filtro atual.
- “Fontes” no Caderno aponta para um painel com ID estável. O conteúdo das
  fontes só é montado quando aberto.
- O playtest com participantes foi adiado pelo owner; não bloqueia estas
  implementações locais nem equivale a validação já realizada em aparelhos.
- Validação local: conteúdo, áudio, assets, build, lint, SW e budgets aprovados;
  450 testes unitários aprovados com dois workers e 294 E2E aprovados em dois
  shards de um worker (128 skips previstos). Rede manteve 14/5 JS/CSS preparados;
  o pacote offline restrito medido ficou em 1,98 MB. Sem publicação.

## Registro 2026-09-07 — Publicação da beta

- Commit `47ebe55` publicado no Worker `minasguess-web`; Version ID
  `69dfc904-48e7-432d-a47e-8db7d8f56607`.
- Build de release passou; produção confirmou Home/Coleção, canonical,
  headers de segurança e SW/manifesto offline iguais aos artefatos de release.
- Evidência local: 450 unitários e 294 E2E aprovados (128 skips previstos).
  Playtest e validação em aparelhos reais continuam pendentes.

## Registro 2026-09-07 — Pacote offline restrito no pior caso

- O gate `offline:check` dependia do sorteio das seis cidades e podia passar
  ou falhar na mesma versão. A issue #20 registrou 2.024.621 bytes no CI
  contra o teto de 2.000.000.
- `npm run offline:budget` agora cotiza o pacote solo nas seis cidades de
  maior peso (2 fotos, AVIF 480/720) e recusa qualquer combinação acima de
  4 MB normal / 2 MB restrito. O teto não sobe.
- As fotos 480 px de jogo (exceto a galeria da Home) passaram a qualidade
  AVIF 48. A galeria permanece 62 em todas as larguras. O AVIF do mapa da
  jornada foi recomprimido para 90 kB, sem recorte nem troca do PNG.
- Pior caso local após o ajuste: 2,69 MB normal / 1,93 MB restrito.
- Validação: `npm run qa:core` aprovado (451 unitários). O sorteio do
  `offline:check` mediu 1,76 MB restrito; o pior caso ficou em 1,93 MB.
- Os commits `47ebe55` e `f238a4a` já estavam em `main` por bypass do
  ruleset; esta correção segue por branch e PR. Sem publicação nesta etapa.

## Registro 2026-09-21 — Responsividade mobile autorizada

- Curiosidade da foto no Quiz: o texto completo fica acessível por rolagem
  dentro do balão (`max-block-size` por breakpoint) em vez de line-clamp;
  foco teclado, `role="region"` com nome acessível e pista de gradiente só
  existem quando há overflow, e a pista some ao chegar ao fim
  (`CuriosityNote` em `Quiz.tsx`, CSS em `QuizDecision`/`QuizOverlays`).
  O balão tem `pointer-events:none` para o toque alcançar a foto; somente
  a janela rolável volta a `pointer-events:auto`, e o overflow usa
  propriedades físicas (`overflow-y`/`overscroll-behavior-y`) por
  compatibilidade com Safari/Android antigos. Gestos reais cobertos por
  E2E dedicado (`quiz-curiosity-scroll.spec.ts`): roda, teclado e toque
  via CDP chegam ao fim, a pista some e nada dispara ampliar imagem ou
  avança a rodada.
- Alvos de toque em 44 px (`--size-touch-min`): botão de planejar do
  Carimbo, link "Planejar visita" da passagem (override de 36 px removido)
  e link de portal do Caderno.
- Dica da jornada: fonte mínima no mobile sobe de 0,58 rem para 0,75 rem
  com quebra segura (sem nowrap), sem estourar o rodapé ou o pular.
- Auditoria de 7 viewports confirmou ausência de overflow horizontal em
  Home, Modos e setups reais ("Montar disputa"/"Montar rota"). O suposto
  corte da Coleção em 667×375 e de `.stampMeta` em 320 era falso positivo
  de medição: a foto do carimbo é fundo escurecido por design e as metas
  não transbordam (verificação em DOM). Nenhuma mudança nesses pontos.
- Validação local: content/audio, build+SW, lint, 455 unitários, budget
  (496,9 kB), E2E mobile/landscape/a11y/cross-browser/coleção, incluindo o
  spec de gestos da curiosidade. Evidências e scripts de auditoria ficam
  fora do repositório; sem publicação.

## Registro 2026-09-22 — Pontos do PageSpeed além do caminho crítico

- Compressão de imagem passou a respeitar o teto do Lighthouse
  (bytes ≤ pixels/6): as fotos da galeria da Home saem de AVIF qualidade 62
  para 46 em todas as larguras, e os derivados WebP de brand reencodam com
  qualidade 78 e effort 6. As fotos de jogo mantêm 48/55. A política fica
  fixada em `src/content/content.test.ts`.
- Cache de `/content/images/`, `/audio/`, `/collectibles/`, `/result-journey/`
  e `/brand/` sobe para 30 dias (`max-age=2592000`), o mínimo que o insight de
  cache ignora. Foto editorial substituída pode persistir até 30 dias no cache
  HTTP de quem já visitou; o cache do Service Worker continua versionado por
  build. As URLs de brand ganham `?v=6` (`BRAND_ASSET_VERSION` em
  `src/brand/assets.ts`; sincronizar `index.html`, `public/site.webmanifest`,
  `public/ai-catalog.json` e `public/.well-known/ai-catalog.json`) e o
  Service Worker casa o cache ignorando a
  query, então arte de marca trocada pede bump da versão em vez de esperar o
  TTL.
- `public/llms.txt` e `public/ai-catalog.json` passam a existir de verdade: o
  fallback SPA devolvia HTML nos dois e o Lighthouse acusava schema ARD
  inválido e llms.txt sem título e sem links. O catálogo segue o schema ARD
  (`specVersion` 1.0).
- Os botões da galeria de rotas declaram o nome acessível igual ao texto
  visível, sem vírgula. Isso **não** fechou o `label-content-name-mismatch`
  em produção: o axe cola os textos de elementos phrasing sem espaço. O
  fechamento real está no registro seguinte.
- A geometria do "Improve image delivery" ficou de fora de propósito: o audit
  compara pixels intrínsecos com a caixa CSS (exige ~1×) enquanto o emulador
  usa DPR 1,75 e celulares reais 2–3× — corrigir significa embaçar as fotos.
  As fichas estreitas da galeria (crop de 37% da foto) também não passam sem
  cair para qualidade ~q30. Opções ficam com o owner: seleção por
  `min-resolution: 2dppx`, ou aceitar o resíduo.
- Validação local: content/audio/brand/runtime checks, build+SW, lint, 455
  unitários, budget (496,9 kB), offline:budget (pior caso restrito 1,87 MB),
  network:check e offline:check aprovados. Sem publicação.

## Registro 2026-09-22 — Publicação e PageSpeed pós-deploy

- Commit `fc7b7ca` publicado no Worker `minasguess-web`; Version ID
  `4b21ef4c-e4c4-4c42-86f8-e8e21488d6a5`. Gate local completo (`qa:local`):
  459 unitários e 297 E2E aprovados (140 skips previstos). Produção conferida:
  canonical/OG absolutos, CSP por nonce em GET, 301 do hostname legado com
  caminho+query, caches 30 dias/immutable, `llms.txt` e `ai-catalog.json`
  reais, brand `?v=6`, SW/manifesto iguais aos artefatos locais, SW ativo e
  segunda visita funcionando offline pelo shell em cache.
- PageSpeed: performance **0,97 mobile / 1,00 desktop** (antes 0,91/1,00);
  FCP 1,8 s e LCP 2,2 s no mobile (antes 2,3 s/3,1 s). Render-blocking,
  LCP discovery e llms-txt passam; cache caiu para 4 kB (só o beacon do
  Cloudflare); agentic-browsing subiu para 0,75.
- Pendências confirmadas em produção: (1) `ard-schema` ainda falha porque o
  audit busca `/.well-known/ai-catalog.json`, que responde o fallback SPA —
  publicar o catálogo também nesse caminho; (2) `label-content-name-mismatch`
  persiste nos botões da galeria: o DOM junta `strong`/`small` sem espaço
  ("ÁguasCaxambu") enquanto o `aria-label` carrega espaço — inserir um espaço
  de texto entre os dois nós resolve sem mudança visual; (3) geometria do
  image delivery e residuais de JS/beacon seguem como registrado acima.
  Playtest em aparelhos reais, preview social e o restante dos itens manuais
  do `RELEASE_CHECKLIST.md` continuam abertos.

## Registro 2026-09-22 — Fechamento de ard-schema e label-content-name-mismatch

- `public/.well-known/ai-catalog.json` passa a publicar o mesmo catálogo ARD
  da raiz: o audit `ard-schema` busca esse caminho e recebia o fallback SPA
  (`Unexpected token '<'`). O teste E2E cobre os dois caminhos, o schema ARD
  e a igualdade entre eles.
- O `label-content-name-mismatch` exigiu um `<br>` sem caixa
  (`.captionBreak { display: none }`) entre o nome e a cidade do cartão da
  galeria: o `visibleVirtual` do axe cola textos de elementos phrasing sem
  espaço (`ÁguasCaxambu`) e converte `br` em espaço, então a quebra faz o
  texto visível casar com o nome acessível, sem efeito visual (bounding
  boxes idênticos com e sem o `<br>`). O teste E2E roda a regra isolada,
  como o Lighthouse — os sweeps WCAG existentes não a incluem.
- Revisão independente: APPROVE, com os achados menores aplicados. Sem
  mudança de imagem ou de visual; demais otimizações seguem fora desta
  rodada.
- Validação: 459 unitários, lint, build, e2e de catálogo/acessibilidade
  (15) e visuais da galeria (45 em desktop+mobile) aprovados. Sem
  publicação nesta etapa.

## Registro 2026-09-22 — CLS zero com fallbacks de métricas compatíveis

- O CLS medido em produção vinha do swap das web fonts. Os `@font-face` em
  `src/styles/global.css` ganharam faces de fallback (`DM Sans Fallback`,
  `Teachers Fallback`, `Londrina Solid Fallback`) em `local()` com
  `size-adjust`, `ascent-override`, `descent-override` e
  `line-gap-override` calibrados contra as métricas reais das web fonts. As
  pilhas em `tokens.css` e nas ocorrências de `"Londrina Solid"` incluem as
  faces novas. Tipografia e layout finais intactos: h1, parágrafo do hero e
  legenda da pilha medem altura idêntica com fallback e com a web font.
- A calibração inicial a 100 px estava errada para a DM Sans: o eixo `opsz`
  da fonte variável muda a largura por tamanho (razão web/fallback 1,031 a
  16 px contra 0,921 medido a 100 px). Recalibrada nos tamanhos reais, o
  parágrafo do hero deixou de cair de 3 para 2 linhas no fallback — era o
  deslocamento de 23 px que restava.
- Investigação do carregamento: as cinco faces WOFF2 usam `font-display:
  swap`, são descobertas só pelo CSS render-blocking (sem preload, que
  anteciparia 141 kB de fontes) e já são subsetadas por `subset-fonts.mjs`.
  As faces de fallback declaram `font-display: swap` para não bloquearem.
- Validação em build de produção com fontes atrasadas em 2,5 s: CLS
  **0,0000 em 6 execuções** (mobile e desktop) contra 0,0403/0,0225 do
  mesmo protocolo antes da correção. O deslocamento de 0,015 restante no
  modo DEV não existe no build de produção. Acessibilidade (sweeps WCAG e
  regra `label-content-name-mismatch`), 459 unitários, lint, build e os
  visuais de Home/galeria (75 e2e) aprovados.
- A galeria de rotas deixou de depender do mapeamento `br` → espaço do
  axe: o nome acessível passa a vir do conteúdo (sem `aria-label`), com um
  espaço de texto real entre o nome e a cidade — igual para qualquer
  extração, incluindo a do axe.

## Registro 2026-09-22 — Publicação dos fechamentos ard-schema e label

- Commit `1fcd8bf` publicado no Worker `minasguess-web`; Version ID
  `140b42e2-73dd-44e1-8e9e-8c257bde6ba8`. Gate `qa:local`: 459 unitários e
  317 E2E aprovados (140 skips previstos). O catálogo ARD foi conferido em
  produção nos dois caminhos, JSON válido e idêntico entre eles.
- PageSpeed (3 execuções): `label-content-name-mismatch` **passa** e o
  `ard-schema` sai de reprovação para 0,9 — sobra um item *Low*: o media
  type `text/markdown` da entrada não está na lista de discovery do ARD (a
  variante listada é `text/markdown; profile="urn:air:agent-skills"`);
  escolher entre a semântica atual e o type listado é decisão do owner.
  `render-blocking`, `LCP discovery` e `llms-txt` seguem passando.
- CLS medido três vezes: **0,089 mobile / 0,015 desktop**, persistente. A
  causa é o swap das web fonts (`LondrinaSolid-Regular.woff2` responde por
  0,049, `DMSans-VariableFont` por 0,016 e o reflow do `body` por 0,024); o
  FCP mais cedo pinta o texto antes das fontes, ampliando o shift medido.
  Correção candidata para outra rodada (`font-display: optional` ou
  métricas de fallback) é mudança tipográfica e ficou fora desta.

## Registro 2026-09-22 — Avisos do PageSpeed: reflow, ARD canônico e limites medidos

- Reflow forçado (~46 ms, mobile): localizado no efeito de centralização da
  galeria de rotas (`HomeRouteGallery`), que media `getBoundingClientRect`
  no primeiro rAF — antes da pintura do frame do commit, forçando o layout
  sincronamente. O segundo rAF mede com o layout já calculado e a escrita
  segue única. Lighthouse local 13.5 contra `vite preview`: `forced-reflow`
  passa (era score 0 na análise de produção).
- ARD canônico: a spec v0.91 define `/.well-known/ard.json` e `rel="ard"`
  como fonte corrente e trata `ai-catalog.json` como predecessor opcional.
  O repositório publica os três caminhos idênticos e o documento anuncia
  `rel="ard"`; os testes e2e cobrem os três e o anúncio. O aviso de media
  type (`text/markdown`) permanece: a única variante markdown da spec é
  `text/markdown; profile="urn:air:agent-skills"` e o guia não é uma skill.
- Calibração dos fallbacks: no Chromium/macOS, Helvetica é métrica-idêntico
  ao Arial (razões iguais até a 4ª casa a 16 px e 47 px), então a calibração
  vale para a família Arial/Helvetica/Liberation/Arimo — que passam a vir
  antes do Roboto nas cadeias `local()`. Roboto não foi medido: as métricas
  verticais são exatas por construção (overrides absolutos), mas a largura
  de quebra pode divergir no Android. **Não se afirma CLS zero em todos os
  aparelhos**; as medições valem para Chromium headless/macOS com Arial.
- CLS desktop 0,015 na Home: investigação encerrada como artefato de ordem
  da primeira pintura — presente com fontes bloqueadas e normais,
  indiferente a `text-wrap`, imagens e ao rAF da galeria, primeiro shift em
  ~40–250 ms com fonte `BODY`. É anterior a esta rodada (o PSI desktop já
  media 0,015–0,02). O novo `npm run cls:check` separa os tetos por viewport
  (mobile 0,005 / desktop 0,02) para continuar pegando a classe de regressão
  de swap de fontes (0,0403/0,0225 antes da correção).
- Teste reproduzível de CLS: `npm run cls:check` roda contra o build de
  produção (`vite preview`), atrasa `/fonts/**` em 2,5 s, aguarda
  `document.fonts`, mede `layout-shift` em mobile e desktop e falha acima
  dos tetos. Integrado ao `qa:core`.
- Imagens apontadas: as fotos (480/960) e o mascote (`bussola.webp`) não têm
  seleção errada de `sizes` — o excedente vem da granularidade dos
  candidatos (256/480, 720/960) contra o DPR do audit e do teto de
  compressão px/6 em arquivos já ajustados. Experimento do mascote: q66
  economiza 14% com degradação de traços finos — recusado. Sem mudança de
  imagem nesta rodada, sem perda de nitidez.
- 4 KiB de cache e 11 KiB de legacy JavaScript: exclusivamente
  `static.cloudflareinsights.com/beacon.min.js` (cache de 24 h). Confirmado
  com Lighthouse local, onde os dois audits passam sem o beacon. Dependência
  externa registrada; analytics preservado.
- JS não usado (24 KiB na entrada): a cobertura do build mostra que o não
  executado é dominado por internals do React (78 KiB de 687 KiB) e por
  fábricas de jogo/competição mantidas quentes de propósito para a transição
  Home → Modos (contrato do `network:check`: 14/5 chunks e 250 ms). Sem
  ganho demonstrável sem quebrar o contrato; permanece documentado.

## Registro 2026-09-22 — Publicação da rodada e recuperação do editorial

- Commits publicados: `1682629` (PR #30 — fallbacks de métricas, galeria sem
  `<br>`, `cls:check`, reflow, ARD canônico) e `c41b6ae` (PR #22 recuperado).
  Version ID `39a053e8-ae91-440d-871c-06a06012b698`; fingerprint do SW
  `e2ffb900df1694e4eb4326418361722357e9ee03bf315f4cf71347198d4839d5`.
- O PR #22 (correções editoriais das 50 cidades) nunca entrou na main: o
  deploy de 08/09 saiu da branch isolada e os deploys seguintes, a partir da
  main, retiraram as correções de produção. Recuperado com merge da main +
  regeneração dos manifestos pelo pipeline; produção confirmada com as
  frases novas e sem as antigas. **Nunca publicar branch antiga isolada.**
- PageSpeed (3 execuções mobile / 2 desktop válidas, medido antes do #22,
  que só altera conteúdo): performance 0,98 / 1,00; CLS 0,0161 / 0,015;
  FCP 1,8 s / 0,48 s; LCP 2,1 s / 0,6 s; TBT 0 ms.
  `label-content-name-mismatch`, `llms-txt`, `font-display`,
  `render-blocking` e `lcp-discovery` passam. `forced-reflow` mantém apenas
  reflow não atribuído — a entrada que apontava para o nosso código sumiu.
- CLS residual mobile 0,0161: legenda da pilha (DM Sans 750) com quebra pela
  seta "→" na largura do card; os componentes Londrina (0,049) e reflow do
  body (0,024) zeraram. Desktop 0,015 = artefato de primeira pintura já
  diagnosticado. Não se afirma CLS zero em todos os aparelhos.
- Fluxos em produção: Home, Modos e offline conferidos (SW ativo, segunda
  visita controlada e Home renderizada com a rede desligada via emulação).

## Registro 2026-09-23 — Triagem das issues abertas (#1, #2, #6, #8, #9, #10, #12, #19)

- **#8 (duas abas)**: reproduzido antes de qualquer alteração. As abas
  compartilham o `localStorage`, mas cada uma guarda em memória uma versão
  mesclada e grava a próxima mutação a partir dela; a aba que carregou antes
  regravava o snapshot que a outra havia substituído. Sintoma exato: restaurar
  uma cópia menor na Coleção voltava com partidas, cidades e conquistas
  antigas. Estratégia adotada: o evento `storage` (somente chaves
  `minasguess_`, mais `clear()`) invalida os caches dos repositórios e o App
  relê o progresso visível, então **dados persistidos vencem a cópia em
  memória**; quando a gravação desta aba já falhou (`failed`/`unavailable`),
  os caches são preservados para não descartar o progresso pendente que a
  issue #9 promete manter e exportar. Implementação em
  `src/persistence/storage-events.ts` e `AppRuntime.watchExternalProgress`
  (`src/app/runtime.ts`, consumido em `src/app/App.tsx`). Duas gravações no
  mesmo instante continuam sendo **last-write-wins consciente**; os merges de
  leitura (união de ids/cidades, `max` de contadores) cobrem o caso
  sequencial, que é o realista. Testes novos: `src/app/multi-tab.test.ts`
  (dois runtimes sobre um storage), `src/persistence/storage-events.test.ts` e
  `tests/e2e/multi-tab.spec.ts` (duas páginas reais no mesmo contexto). Ambos
  falharam antes da correção e passam depois. O prefixo da chave fica local em
  `storage-events.ts` de propósito: importar `backup-types` cria um chunk
  compartilhado novo e estoura o orçamento de assets preparados do Modos
  (`network:check` mediu 15/5 contra o teto 14/5).
- **#9 (localStorage indisponível)**: fechada com a implementação e os testes
  já integrados — detecção de falha em `src/persistence/session-storage.ts`
  (`available`/`unavailable`/`failed`), aviso não bloqueante fora do Quiz
  cronometrado e "Baixar cópia desta aba" em `src/app/App.tsx`, com a partida
  jogável (as escritas continuam engolidas por `writeJson`). Nenhum código
  novo foi necessário.
- **#10 (folha de dica: foco, oscilação e reduced motion)**: cobertura E2E
  ampliada — `accessibility.spec.ts` verifica Tab/Shift+Tab presos na folha, o
  fundo `inert` enquanto ela está aberta e o retorno do foco no Escape. Além
  disso o botão de dica se deslocava 2 px no hover e, com o cursor na borda de
  ataque, alternava entre duas posições a cada frame, deixando o clique sem
  estabilizar. A regra de hover agora muda só cor e sombra
  (`QuizDecision.part.css`), preservando o "afundar" pela sombra de 3 px para
  1 px e mantendo a aparência normal; o deslocamento saiu do hover. A
  neutralização em `prefers-reduced-motion` (`QuizOverlays.part.css`) ganhou
  especificidade acima de `.hintButton:active` para não depender da ordem dos
  arquivos no bundle. Cobertura em `motion-budget.spec.ts`: com o ponteiro
  parado na borda superior o botão mantém **uma** posição entre frames (antes
  eram duas), o `transform` segue `none` durante o toque sob movimento
  reduzido e a folha abre sem animação, focável e fechável por Escape —
  verificado nos cinco projetos Chromium, com o guard vermelho antes da
  correção. O mesmo padrão de `translate(2px, 2px)` no hover continua nas
  alternativas de resposta e em outros botões do jogo, sem alteração nesta
  rodada.
- **#12 (conquistas e segredos)**: novo `tests/e2e/collection-progress.spec.ts`
  completa uma partida real (Clássico, ordem determinística), confere as
  descobertas no board do Carimbo e verifica conquistas e segredos na Coleção
  antes e depois do reload. As referências antigas a notice
  (`CollectionNotice`) não existem mais no produto: o feedback contextual
  atual (comprovante na foto, microconfirmação, presente na folha de dica) é o
  que o teste cobre.
- **#1/#2/#6 (validação humana)**: `PLAYTEST_PROTOCOL.md` passou a descrever
  **uma rodada única** — playtest de 5–8 pessoas, bloco de aparelhos e
  navegadores reais e bloco de share/ranking/Coleção pós-reload — no produto e
  domínio atuais (`https://minasguess.com.br`), com quadro de registro e o
  registro por issue. `RELEASE_CHECKLIST.md` acompanha os mesmos itens e
  aponta para essa rodada. A rodada continua pendente de pessoas e aparelhos
  reais: nenhum teste automatizado foi usado como substituto.
- **#19 (assets do Pablo)**: `public/result-journey/README.md` ganhou a tabela
  dos cinco PNGs (quatro poses + mapa) com sha256, para a confirmação escrita
  referenciar arquivos exatos. Nenhuma licença foi presumida, nenhum asset foi
  substituído e ninguém foi contatado; a confirmação segue pendente com o
  owner.
- Validação local: `qa:core` completo aprovado (463 unitários, 76 arquivos),
  `sw:check` (fingerprint `ee4a3298a9a397837627f2e80341adacbcd3bc9ceaf979e7632af7631e548886`),
  `budget` (497,6 kB, teto 615 kB), `offline:budget` (pior caso restrito
  1,900 MB / normal 2,630 MB), `network:check` (normal 552 kB com 14/5 chunks
  preparados, restrito 366 kB, Modos 89/96 ms), `offline:check`
  (1,83 MB restrito; partida solo 2,45 MB; competição 2 planos) e `cls:check`
  (mobile 0,0000; desktop 0,0150). E2E alvo: `multi-tab`, `collection-progress`,
  `accessibility`, `motion-budget`, `collection` e `collection-backup`.
  Sem publicação nesta rodada: o deploy do commit `1682629`/`c41b6ae`
  registrado no PR #31 é de outro fluxo.

## Registro 2026-09-23 — Integração dos PRs #32/#33 e publicação

- **Integração**: PR #32 (`fix/multi-tab-storage-sync`) e PR #33
  (`test/issue-coverage-and-human-validation`) mergeados na `main` sem bypass —
  o ruleset `Protect main` exige apenas PR (0 aprovações obrigatórias; os
  commits estão atribuídos ao owner). Merge commits: `9cc5676` (PR #32) e
  `5779556` (PR #33, head da `main` publicada, já com a `main` do #32 dentro).
  A revisão externa apontou 0 bloqueadores e o CodeRabbit 0 issues em cada PR.
- **Gate antes do deploy**: `npm run qa:local` aprovado na `main` integrada —
  **464 unitários** (76 arquivos, os 3 casos de `src/app/multi-tab.test.ts`
  incluídos) e **330 E2E**, sem falhas; `budget` 497,6 kB; `network:check`
  552 kB normal / 366 kB restrito com 14/5 chunks preparados e Modos em
  110/98 ms; `offline:budget` 1,900 MB restrito e 2,630 MB normal;
  `offline:check` 1,79 MB restrito e partida solo 2,27 MB; `cls:check` mobile
  0,0000 / desktop 0,0150.
- **Publicação**: build de release com `VITE_SITE_URL=https://minasguess.com.br`
  (`RELEASE_BUILD_OK`) e deploy no Worker `minasguess-web`; Version ID
  `1b4041f5-f233-4b9e-a9ab-4defc09ceab2`; fingerprint do Service Worker
  `b5372567d51ad621b247e5e4e94e6b0ffaa4a67967718c0ebcc6c7129d794787`;
  `sw.js` e `offline-assets.json` byte a byte iguais aos artefatos locais.
- **Verificação em produção**: canonical/og:url/og:image absolutos; CSP por
  nonce em GET; 301 do hostname legado preservando caminho+query; cache de 30
  dias em `/content/images/`, `/audio/`, `/brand/`, `/collectibles/`,
  `/result-journey/` e 1 ano immutable em `/assets/`; `llms.txt`, `robots.txt`,
  `sitemap.xml` e os três caminhos do catálogo ARD (`specVersion` 1.0,
  idênticos); brand `?v=6`; JSON-LD presente. No navegador: Home e Modos pela
  Home; Service Worker ativo e Home renderizada com a rede cortada; botão de
  dica com **uma** posição sob o ponteiro na borda (hover aplicado), sem
  `transform` durante o toque sob movimento reduzido, folha sem animação e
  Escape devolvendo o foco; `tests/e2e/multi-tab.spec.ts` rodado contra a
  origem publicada (cópia restaurada adotada pela outra aba sem recarregar e
  sem ressuscitar o progresso antigo) e `collection-progress.spec.ts` também
  verde na origem publicada.
- **Escopo do que foi entregue**: sincronização entre abas em **ações
  sucessivas**; gravações simultâneas seguem last-write-wins e continuam
  rastreadas na issue #8, que permanece aberta. A #10 (folha de dica: foco,
  oscilação e reduced motion) e a #12 (partida → conquistas/segredos → Coleção
  pós-reload) foram fechadas com evidência de integração e produção. #1, #2,
  #6 (validação humana) e #19 (autoria dos assets) seguem abertas.
- **Pendências não repetidas nesta rodada**: PageSpeed não foi remedido (fora do
  pedido, sem novas otimizações), preview social manual, rodada humana em
  aparelhos reais e a confirmação escrita do Pablo seguem conforme a
  `RELEASE_CHECKLIST.md`.

## Registro 2026-09-24 — Nossa história, guia de Santa Rita, menu mobile e Carta Coringa

- **Home**: “Nossa história” (`#atlas-historia`) entra entre a galeria de rotas
  e o manifesto, no mesmo padrão editorial das outras seções, com a origem
  real do jogo (a procura do projeto para a FETIN, a proposta da Maria Clara, a
  campanha de turismo de Santa Rita) e quatro fatos verificáveis. Sem datas,
  prêmios ou parcerias que o repositório não possa comprovar. A navegação
  central ganha “Nossa história” e “Santa Rita”; **abaixo de 60 rem** os cinco
  itens passam a viver numa divulgação “Menu” (`aria-expanded`/`aria-controls`,
  fecha por Escape, por toque fora e ao escolher um item, devolvendo o foco ao
  botão no Escape). Antes, os links centrais simplesmente desapareciam nessa
  largura.
- **Guia público** `?screen=santa-rita` (“O que fazer em Santa Rita do
  Sapucaí”): cinco experiências (praça Santa Rita e santuário, Museu Histórico
  Dr. Delfim Moreira, Centro de Memória Inatel, Serra do Paredão com o Parque
  Ecológico Municipal, Santo Cruzeiro), cada uma com fontes oficiais ou
  primárias (Prefeitura, Santuário de Santa Rita de Cássia, Instituto
  Brasileiro de Museus, Inatel, CONARQ) e um campo “o que confirmar antes de
  ir”. Nenhum horário, preço ou endereço é afirmado sem a página que o publica;
  contato de terceiro aparece atribuído à fonte. O texto declara curadoria
  inicial e revisão editorial pendente. Chega pela navegação da Home, pelo
  botão “Guia da cidade” do Caderno de Santa Rita na Coleção e pelo
  `public/llms.txt`.
- **Bundle**: o guia é importado **estático** pelo chunk do App. Qualquer
  entrada lazy nova, mesmo pequena e sem o manifesto de conteúdo, tira o React
  DOM para um chunk compartilhado e faz o `network:check` medir 5 chunks
  críticos de JS contra o teto de 4; a decisão está comentada no `App.tsx` e o
  orçamento segue 4/2 JS/CSS com 14/5 preparados.
- **Carta Coringa**: capítulo novo da Coleção (nome das cidades bloqueadas,
  nunca a foto) com confirmação explícita e sem gasto em cidade já descoberta
  ou com o passaporte completo. A carta é única por progresso salvo e o gasto
  roda inteiro numa seção exclusiva da Web Locks API: a revisão de 25/09/2026
  substituiu a leitura seguida de gravação entregue nesta rodada (ver o registro
  seguinte) — a trava serializa as abas e uma gravação de carimbo recusada
  devolve a carta (`storage-failed`, não “usada”). O carimbo entra na rota e
  conta para as metas de cidade, mas a descoberta por carta **não** é acerto:
  acertos, pontuação, partidas jogadas, ranking e conquistas ficam intactos. A
  cópia `.json` da Coleção carrega a carta junto (`minasguess_`) e não existe
  conta: a carta vale para o progresso daquele navegador.
- **Validação**: `qa:core` aprovado (494 unitários em 80 arquivos; `budget`
  520,0 kB contra o teto de 615 kB; `offline:budget` 1,931 MB restrito e
  2,661 MB normal; `cls:check` mobile 0,0000 / desktop 0,0150; `network:check`
  560 kB normal e 374 kB restrito, Modos em 105/80 ms). E2E completo: **358
  aprovados e 179 skips previstos, sem falhas**, com os novos
  `city-guide.spec.ts` e `joker-card.spec.ts`, a Home e o sweep de
  acessibilidade cobrindo a tela nova. Dois bugs reais apareceram no caminho e
  ficaram corrigidos: a Home leve da rota `?screen=home` não abria o guia e o
  índice das escolhas da carta falhava contraste WCAG AA.
- **Pendências**: revisão editorial do guia com quem conhece Santa Rita e a
  confirmação dos contatos citados; a rodada humana em aparelhos reais segue
  como na `RELEASE_CHECKLIST.md`. Mudança local, sem publicação.

## Registro 2026-09-25 — Revisão da Carta Coringa: trava entre abas, coerência e fontes

- **Uso único de verdade**: o gasto roda inteiro dentro de uma seção exclusiva
  da Web Locks API (`JOKER_CARD_LOCK_NAME` = `minasguess_joker_card_v1`,
  consumida em `src/app/commands/joker-card.ts`): ler, decidir, gastar e
  carimbar sem outra aba intercalar um read-then-write. O repositório sozinho
  não serializa nada: sem a API o comando recusa com `unsupported` e **não
  escreve**, sem fallback de leitura seguida de gravação. **Duas gravações
  simultâneas da mesma chave por abas diferentes seguem last-write-wins e
  continuam rastreadas na issue #8: este registro não fecha o caso geral.**
- **Decisão pela verdade persistida**: `createSessionStorage.readPersisted` e
  `PersistedReader`/`createPersistedReader` (`src/persistence/storage.ts`,
  `session-storage.ts`) leem o que o navegador realmente tem, ignorando a fila
  pendente da aba; `use`/`release` da carta e `restore` do carimbo usam essa
  leitura. Quando o carimbo é recusado, o comando grava o snapshot de viagem de
  volta (`TravelRestore.persisted`) e devolve a carta pelo token do gasto
  (`usedToken`): carta gasta por outra aba — ou trazida por uma cópia
  restaurada — é **adotada**, nunca apagada. Estados possíveis: `storage-failed`,
  `undo-failed` (devolução não confirmada) e `already-used` (a outra ponta
  venceu). Tela, leituras e cópia exportada mostram o mesmo quadro.
- **Escopo do catálogo**: `all-discovered` conta apenas ids do catálogo em vigor
  (`JokerCardContext.catalogCityIds`); ids antigos vindos de cópias não enchem
  mais o passaporte nem gastam a carta.
- **Restauração sem recarregar e prévia**: o capítulo deriva o que mostra da
  propriedade `progress` (sem efeito de reset), então restaurar uma cópia
  anterior ao uso devolve o seletor na hora. A prévia de revisão recebe a porta
  sem `onUse` e explica “Prévia de revisão … não grava nada” em vez de responder
  “já usada”. Um guarda de pendência e o botão “Carimbando…” impedem o clique
  duplo.
- **Guia**: o link do santuário deixou de apontar para Cássia, MG
  (`santuariocassia.com.br`) e passa a ser a página da paróquia de Santa Rita do
  Sapucaí na Arquidiocese de Pouso Alegre — o slug ainda diz “caldas” e isso
  está comentado no arquivo; o sítio próprio do santuário não resolve e por isso
  não é citado. A praça vira “Praça Santa Rita, S/N — Centro”, o texto da devoção
  segue Prefeitura e Arquidiocese, os horários divergentes do museu entre
  Prefeitura e Ibram ficam explícitos, o apelido “Espaço Memória Inatel” (não
  verificável) sai e o texto de revisão registra a conferência de fontes em
  25/09/2026 — município, título e destino de cada link — sem afirmar horário,
  preço ou condição de visita. O teste do guia passa a exigir hosts oficiais e a
  ausência do domínio de Cássia.
- **Testes**: reprodutores para cada defeito, verificados vermelhos contra o
  comportamento anterior (trava ausente, sem rollback do carimbo, contagem por
  ids antigos e estado vindo da memória do componente). Unitários: decisão pela
  verdade persistida, devolução por token, coerência com `createSessionStorage`
  (tela, leituras e exportação) e prévia. E2E: duas abas confirmando no mesmo
  instante com a trava segurada pelo teste, restauração sem recarregar e rota de
  prévia.
- **Validação (`npm run qa:local`, gate completo)**: `content:check`,
  `audio:check`, `brand:check`, manifestos de runtime, `build` + `sw:check`,
  `budget` (524,0 kB no total; entrada 217,2 kB), `offline:budget` (1,934 MB
  restrito / 2,665 MB normal no pior caso), `cls:check` (mobile 0,0000 /
  desktop 0,0150), `network:check` (561 kB normal / 375 kB restrito, crítico
  4/2, preparados 14/5, Modos 104/96 ms), `offline:check` (1,81 MB restrito;
  partida solo 2,29 MB; competição 2 planos) e `lint`. **516 unitários** em 80
  arquivos e **360 E2E aprovados, 187 skips previstos, sem falhas**.
- **Falhas de teste encontradas pelo gate (não do produto)**: o sweep de
  acessibilidade media o guia durante a animação de entrada (a opacidade em
  ~85% leva o contraste do “olho” de 6,34:1 para 4,49:1) e agora espera as
  animações em curso antes do axe; o teste da divulgação mobile clicava no
  centro da seção do manifesto, que pode cair no “Jogar agora” que a fecha, e
  passa a mirar o título; o teste simultâneo contava as gravações antes de as
  tentativas enfileiradas rodarem.
- **Limitações**: a trava depende de Web Locks (sem ela a carta recusa com
  mensagem em vez de arriscar uso duplo); o host `arquidiocesepa.org.br` não
  respondeu da rede local na conferência final (a página foi verificada na mesma
  rodada por busca); o caso geral de gravações simultâneas segue na issue #8; a
  revisão editorial das fontes do guia continua pendente. Mudança local, sem
  publicação.

## Registro 2026-09-25 — Fila pendente reconciliada com a verdade persistida

- **Carta recusada**: quando o navegador recusava a gravação da própria carta,
  `use()` respondia `storage-failed`, mas a fila pendente do
  `createSessionStorage` continuava com o registro gasto: `jokerCards.read()` e
  a cópia exportada mostravam a carta usada sem que o navegador tivesse registro
  algum. Agora a tentativa recusada sai da fila e resposta, leitura, tela e
  `.json` dizem a mesma coisa (carta disponível). A devolução recusada segue o
  mesmo princípio no sentido oposto: o navegador continua com a carta gasta e a
  tela e a exportação mostram “usada” — nunca uma devolução que não foi gravada.
- **Passaporte movido durante a reversão**: com o carimbo recusado e outra aba
  mexendo no passaporte antes de `restore()`, a adoção do valor persistido
  deixava o carimbo recusado na fila pendente: `read()` e a exportação
  ressuscitavam essa cidade (e o snapshot antigo) em vez de mostrar o passaporte
  da outra aba. Agora adotar o valor persistido descarta a tentativa pendente —
  leitura e `.json` adotam o passaporte inteiro, sem reintroduzir nada e sem
  sobrescrever a mudança legítima da outra aba com um snapshot antigo.
- **Mecânica**: `createSessionStorage.setItem` só marca o valor observado depois
  de uma gravação confirmada (uma gravação recusada continua na fila, como desde
  06/09, mas não é exportada como se o navegador a tivesse aceitado) e ganha
  `discardPending(key)`, que relê o valor do navegador e descarta a alteração não
  gravada; quando a releitura falha, o último valor confirmado é preservado.
  `PendingDiscard` entra por injeção nos repositórios da carta e do carimbo
  (`createJokerCardRepository`, `createTravelStampRepository`) e é ligado em
  `runtime.ts`. `apply`/`discoverCity` sem reversão continuam preservando a fila
  pendente, como promete a issue #9.
- **Tela**: `undo-failed` é a única resposta que descreve uma carta incerta (a
  devolução não foi confirmada), então o aviso “Recarregue a página …” continua
  visível também quando o progresso mostra a carta usada; antes ele desaparecia
  nesse caso.
- **AGENTS.md**: o registro de 24/09/2026 da Carta Coringa ainda descrevia o
  gasto como compare-and-set; a frase passou a apontar a seção exclusiva da Web
  Locks API e a substituição registrada em 25/09/2026.
- **Testes**: oito reprodutores novos, verificados vermelhos contra o
  comportamento anterior — fila pendente da carta recusada no repositório, no
  comando e na composição real da Coleção (`use-joker-card.test.tsx`, runtime +
  porta), devolução recusada, adoção do passaporte movido no repositório e no
  comando, `discardPending` com e sem releitura e o aviso de devolução não
  confirmada na tela. O harness do comando da carta injeta `discardPending` como
  o runtime.
- **Validação (`npm run qa:local`, gate completo)**: `content:check`,
  `audio:check`, `brand:check`, manifestos de runtime, `build` + `sw:check`
  (fingerprint `3c6449860e29223a7ee8f4b0befafbe27f4c007f893ed62ef7f2a04589afadd7`),
  `budget` (524,2 kB no total; entrada 217,2 kB), `offline:budget` (1,935 MB
  restrito / 2,665 MB normal no pior caso), `cls:check` (mobile 0,0000 /
  desktop 0,0150), `network:check` (561 kB normal / 375 kB restrito, crítico
  4/2, preparados 14/5, Modos 100/96 ms), `offline:check` (1,84 MB restrito;
  partida solo 2,37 MB; competição 2 planos) e `lint`. **525 unitários** em 81
  arquivos e **360 E2E aprovados, 187 skips previstos, sem falhas**.
- **Limitações**: a fila pendente continua guardando progresso não gravado de
  `apply`/`discoverCity` enquanto nada o reconcilia (promessa da issue #9); o
  caso geral de gravações simultâneas segue na issue #8; a revisão editorial do
  guia continua pendente. Mudança local, sem publicação.

## Registro 2026-09-25 — Carta Coringa recuperável e telas públicas próprias

- **Carta Coringa, gravação aceita sem confirmação**: `joker-card.ts` ganhou o
  status `unconfirmed` e `confirmWrite()`, que relê o valor gravado até três
  vezes antes de admitir que não conseguiu comprovar. A tentativa nunca responde
  “a carta continua disponível” nem carimba em silêncio: a Coleção mostra “Em
  conferência”, sem seletor e sem oferecer um segundo gasto, enquanto o estado
  não é confirmado (`CollectionJokerCard`, `.statusPending`).
- **Reconciliação**: `commands/joker-card.ts` ganhou `reconcile()`, que roda
  dentro da mesma seção exclusiva, lê a **carta persistida** e, quando ela nomeia
  uma cidade do catálogo em vigor ainda ausente do Passaporte, completa o
  carimbo por `travel.reconcileStamp` + `secrets.syncCollections`. Abrir a
  Coleção (`refresh`) ou recarregar a página chama a reconciliação; um id fora do
  catálogo, a carta devolvida ou uma leitura ainda recusada não inventam carimbo.
- **Carta Coringa, gravação recusada**: depois de `discardPending`, `use()` relê
  o valor persistido e passa a responder `already-used` quando outra aba já
  gastou a carta (antes devolvia o progresso antigo); se essa releitura falhar, a
  resposta é `unconfirmed` em vez de `storage-failed`.
- **Telas públicas próprias**: “Nossa história” (`?screen=historia`;
  `src/content/story.ts` + `src/screens/Story.tsx`) e “Santa Rita”
  (`?screen=santa-rita`, já existente) abrem pelo navbar no desktop e no menu
  abaixo de 60 rem, com rota direta copiável, foco no `h1` e retorno para a Home.
  A seção da Home virou convite curto (`home-story-invite`) e o texto longo, com
  as fontes, vive só na tela própria.
- **Offline sem promessa**: a Home não afirma mais “funciona offline depois da
  primeira visita”. O fato aparece na tela Nossa história como “partida offline
  com preparo: o pacote da partida é baixado antes de jogar”.
- **Defeito que o e2e pegou**: a landing leve (`RootApp`), mostrada antes de o
  caderno carregar, não recebia `onStory`, então o botão “Nossa história” do
  navbar ficava mudo nessa janela. O shell passa a abrir `?screen=historia` como
  já fazia com `?screen=santa-rita` e `?screen=credits`.
- **Testes**: casos escritos antes da correção (vermelhos de verdade) em
  `src/persistence/joker-card.test.ts`, `src/app/commands/joker-card.test.ts`,
  `src/app/use-joker-card.test.tsx` (runtime real + Coleção) e
  `src/screens/CollectionJokerCard.test.tsx`; a navegação em
  `src/screens/Story.test.tsx`, `src/app/routes.test.ts`, `src/screens/Home.test.tsx`
  e nos e2e `public-screens.spec.ts` (navbar desktop e menu, rota copiável,
  teclado e retorno), `home.spec.ts` e a entrada `historia` de
  `accessibility.spec.ts`.
- **Validação (`npm run qa:local`)**: `content:check`, `audio:check`,
  `brand:check`, manifestos de runtime, `build` + `sw:check` (fingerprint
  `db133d340473acee21f983aebe05e94795ed7726513fa3978c08605c921c838b`), `budget`
  (528,4 kB no total; entrada 216,5 kB), `offline:budget` (1,941 MB restrito /
  2,672 MB normal no pior caso), `cls:check` (mobile 0,0000 / desktop 0,0150),
  `network:check` (562 kB normal / 376 kB restrito, crítico 4/2, preparados
  14/5, Modos 119/92 ms), `offline:check` (1,84 MB restrito; partida solo
  2,37 MB; competição 2 planos) e `lint`. **541 unitários** em 82 arquivos e
  **374 E2E aprovados, 193 skips previstos, sem falhas**.
- **Limitações**: a fila pendente de `apply`/`discoverCity` continua sem
  reconciliação (issue #9); o caso geral de gravações simultâneas segue na issue
  #8; a curadoria editorial das experiências de Santa Rita continua pendente com
  o time. Mudança local, sem publicação.


