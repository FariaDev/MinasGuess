# Guia de ownership técnico do MinasGuess Web

Este é o guia permanente de Lucas para entender, revisar e apresentar a
aplicação web do MinasGuess. Ele também é o ponto de continuidade entre threads:
depois de cada implementação relevante, o agente deve atualizar as partes
afetadas e acrescentar uma entrada curta no registro final.

O fluxo de trabalho continua sendo orientado à entrega. Quando Lucas autorizar
uma implementação, o agente deve primeiro implementar e validar. A explicação
vem depois do resultado pronto; ela não substitui o trabalho nem exige que Lucas
passe por uma aula ou questionário antes de o agente codar.

```text
implementar -> validar -> atualizar este guia -> explicar
```

## 1. Contexto honesto do projeto

O MinasGuess começou como um jogo no Construct 3. A versão web foi criada para
facilitar manutenção, publicação, testes e evolução fora do editor visual.

Lucas está entrando no segundo período de Engenharia de Software e estudou
formalmente principalmente C++. A migração para React e TypeScript foi feita com
forte assistência de IA. A meta de ownership não é fingir autoria manual de cada
linha: é conseguir explicar as decisões, localizar responsabilidades, revisar
mudanças, executar validações e reconhecer os limites do próprio entendimento.

Uma forma precisa de explicar isso ao orientador é:

> O jogo começou no Construct 3. Para facilitar manutenção, publicação e
> evolução, decidi migrá-lo para uma aplicação web. Como eu ainda não havia
> estudado TypeScript e React formalmente, usei IA intensivamente na
> implementação. Eu defini e revisei o comportamento esperado, acompanho as
> validações e estou assumindo progressivamente o código. Não afirmo que escrevi
> manualmente todas as linhas, mas consigo explicar o fluxo principal, as regras
> e como o projeto é verificado.

## Estado vigente (2026-08-21)

Leia isto antes do registro contínuo. O registro guarda tentativas revertidas;
esta seção é o que vale agora.

- Home: landing fotográfica. Sem os quatro modos. “Jogar agora” e o item
  Modos da navbar abrem `?screen=modes`.
- O card fotográfico da Home usa a pilha escolhida no playtest. Clique ou
  teclado avança para a próxima pista, a última volta à primeira e não existe
  mais switch no canto. A lista atual tem quatro fotos: duas de Poços de
  Caldas, uma de Capitólio e uma de São Thomé das Letras.
- A Home não tem mais “Como funciona”, timeline ou CTA verde separado. Depois
  do hero, um manifesto editorial claro fecha com “Toda cidade deixa pistas.”,
  um único mascote estático e “Jogar agora”. “O jogo” na navbar aponta para ele.
- ModeSelection: disco tátil oficial com quatro tabs permanentes e uma ficha
  editorial ao lado; Clássico pré-selecionado; setas/Home/End.
- Setups: Competição e Personalizado oficiais continuam estáveis. Em
  desenvolvimento, a direção Mesa foi escolhida para a Competição. O
  Personalizado voltou a uma ficha de formulário única depois da rejeição de
  Roteiro, Frase e Disco. Nenhum preview entra no bundle de produção antes da
  promoção.
- Quiz: fotografia continua protagonista. A decisão usa uma ficha tátil com
  alternativas de cantos médios; depois de responder, o h1 é o nome da cidade,
  as respostas marcada/correta ficam rotuladas e o painel não repete o nome.
- Feedback de coleção é contextual, não uma fila global. Fetimon novo mostra
  um comprovante breve sobre a foto; repetido recebe só uma confirmação local;
  presente explica a descoberta dentro da própria folha de dica. Segredo vindo
  da fala rara aparece junto dela. Nenhum desses avisos rouba foco ou exige
  fechar uma notificação.
- Coleção está restaurada ao estado do Worker publicado: Segredos → Conquistas
  → Fetimons → Cidades, em quatro seções separadas com contadores e catálogos
  completos. Itens bloqueados preservam os cartões anônimos; cidades descobertas
  abrem o Caderno e as bloqueadas continuam sem ação.
- Créditos estão restaurados ao colofão editorial do Worker: cabeçalho global,
  equipe e ferramentas à esquerda, autoria/licenças à direita, 100 registros no
  disclosure técnico e contato no rodapé. Não há mascote nessa tela.
- Movimento: uma ação tem no máximo um gesto expressivo. A pilha se move apenas
  quando a foto troca; seleção e Quiz usam transições funcionais; o Resultado
  tem celebração curta. Coleção e Créditos preservam as entradas breves do
  Worker, com tratamento reduzido próprio. A jornada do Pablo permanece o único
  trecho longo.
- Resultado em protótipo: somente em desenvolvimento,
  `?screen=result&prototype=board` oferece Placar de estrada, Caderno de viagem
  e Passaporte final para comparar hierarquias. Caderno é a direção em
  iteração: uma abertura editorial divide veredito, pontuação e ações à esquerda
  da rota; métricas, carimbo e ranking formam o rodapé compacto. Vitórias usam
  uma única queda de confete distribuída pelo viewport. O board oficial e a
  jornada do Pablo não mudaram; o seletor e os três layouts não entram no
  bundle publicado.
- Share da partida: PNG sem nome de cidade, sem `url` no arquivo.
- Share do carimbo: só no Caderno de cidade descoberta; nomeia essa cidade.
- Jornada (~22–27 s): recorte do Pablo. Voltar da Coleção não a reinicia.
- Catálogo: 50/100. Nove stills trocados em 2026-08-16; Carmo fala do coreto.

Não reabrir: Maps, contas, ranking global, Construct, logo, Home lobby,
“Jogar agora” começando Clássico, tutorial jogável, look-cues, plaque,
cartaz, cardápio de modos, mute, música, swap em massa de igrejas.

## 2. Vocabulário mínimo

### JavaScript, TypeScript e React

- **JavaScript** é a linguagem executada pelo navegador.
- **TypeScript** é JavaScript com um sistema de tipos que detecta muitos erros
  antes da execução. Vite transforma o TypeScript em JavaScript para o
  navegador.
- **React** é uma biblioteca para descrever e atualizar interfaces por meio de
  componentes e estado.
- **CSS** cuida principalmente da apresentação visual. React não substitui CSS.

### `.ts`, `.tsx` e JSX

- `.ts` é TypeScript sem JSX. É comum em regras, tipos, persistência e scripts.
- `.tsx` é TypeScript com permissão para escrever JSX.
- JSX é uma descrição da interface, como `<button>Responder</button>`.
- Um componente React é normalmente uma função que recebe `props` e devolve
  JSX.

O componente não altera o DOM diretamente. React executa o componente, compara
o JSX novo com o anterior e atualiza somente o DOM necessário.

### Estado e evento

- **Estado** descreve como o jogo está agora.
- **Evento** descreve algo que aconteceu ou foi solicitado.
- **Reducer** combina o estado anterior com o evento e devolve o próximo estado.

Modelo:

```text
estado anterior + evento -> reducer -> próximo estado
```

Um evento não precisa vir de clique. `tick`, por exemplo, vem do relógio.

## 3. Arquitetura em uma frase

> `Quiz` comunica a ação, `App` despacha, `session/api` encaminha e mantém o
> núcleo, o reducer calcula, `App` guarda o novo estado e React renderiza.

## 4. Mapa da arquitetura

```mermaid
flowchart TD
    A["source/<br/>rodadas, fontes, imagens e áudios mestres"]
    B["scripts/<br/>verificação e geração"]
    C["src/content/generated/<br/>manifesto e atribuições"]
    D["public/content e public/audio<br/>assets para o navegador"]
    E["main.tsx"]
    F["App.tsx<br/>composição e orquestração"]
    N["app/runtime, routes e hooks<br/>dependências e efeitos recorrentes"]
    G["session.ts / game-core/api.ts<br/>fachada e estado interno"]
    H["game-core/reducer.ts<br/>transições e regras"]
    I["screens/*.tsx<br/>interface React"]
    J["persistence/<br/>ranking, Passaporte e Fetimons"]
    K["React DOM"]
    L["collectibles/<br/>catálogo e posicionamentos"]
    M["public/collectibles/<br/>PNGs autorizados"]

    A --> B
    B --> C
    B --> D
    E --> F
    C --> F
    F --> N
    N --> G
    F --> G
    G --> H
    H --> G
    G --> F
    F --> I
    I --> F
    L --> F
    L --> I
    F --> J
    F --> K
    I --> K
    D --> K
    M --> K
```

### Responsabilidades principais

| Área | Responsabilidade | Arquivos principais |
| --- | --- | --- |
| Entrada | Entregar o HTML e montar React | `index.html`, `src/main.tsx` |
| Orquestração | Conectar telas, núcleo e fluxos de competição, coleção e resultado | `src/app/App.tsx` |
| Runtime web | Montar conteúdo, sessão e adapters de persistência/áudio uma vez | `src/app/runtime.ts` |
| Rotas técnicas | Interpretar `?screen=` e mapear fases do jogo para telas | `src/app/routes.ts` |
| Efeitos recorrentes | Desbloquear/descartar áudio; manter relógio e prefetch da rodada | `src/app/use-user-audio.ts`, `use-round-runtime.ts` |
| Sessão | Oferecer operações convenientes sobre o núcleo | `src/app/session.ts` |
| Núcleo | Manter estado interno e despachar ao reducer | `src/game-core/api.ts` |
| Regras | Calcular transições, resposta, tempo e fim | `src/game-core/reducer.ts`, `rules.ts` |
| Tipos | Definir estados, eventos e resultados possíveis | `src/game-core/types.ts` |
| Seleção | Montar partidas adaptativas, evitando repetição e priorizando lacunas | `src/game-core/selection.ts`, `round-plan.ts` |
| Interface | Renderizar Home, modos, quiz, resultado, Coleção e competição | `src/screens/*.tsx` |
| Competição | Orquestrar 1v1 no mesmo aparelho (setup, handoff, placar); não é `GameMode` do core | `src/competition/` |
| Colecionáveis | Definir Fetimons e suas colocações sem alterar as fotografias | `src/collectibles/catalog.ts`, `public/collectibles/` |
| Conteúdo | Validar e resolver cidades, imagens e atribuições | `src/content/` |
| Persistência | Ler e escrever ranking, carimbos e Fetimons no navegador | `src/persistence/` |
| Áudio | Desbloquear e tocar efeitos sonoros | `src/audio/` |
| Finalização | Aplicar ranking, carimbo, conquistas, replay e segredos com uma tentativa canônica; devolver o cue final para o `App` | `src/app/commands/finish-match.ts`, `src/app/App.tsx` |

`App.tsx` continua sendo o ponto de composição React, mas não cria mais seus
adapters nem implementa diretamente os ciclos de vida de áudio e rodada. O
módulo `runtime.ts` esconde a montagem das dependências atrás de
`createAppRuntime`; `routes.ts` concentra a tradução entre URL, fase e tela; os
hooks internos possuem efeitos sem interface visual. Essa divisão é estrutural:
não muda regras, telas, persistência nem a jornada pós-partida.

## 5. Fluxo completo de uma resposta

### Passo 1: React mostra o Quiz

`App.tsx` guarda o estado React em `gameState`. Quando a fase é
`active-round` ou `answered-feedback`, `App` inclui `<Quiz />` na árvore e passa
`content`, `state` e callbacks.

### Passo 2: o jogador escolhe uma alternativa

`Quiz.tsx` recebe o clique e chama:

```text
onAnswer(optionIndex)
```

`Quiz` não calcula a resposta e não altera o estado principal.

### Passo 3: App cria o evento do jogo

O callback definido em `App.tsx` despacha um evento equivalente a:

```text
{ type: "answer", optionIndex: 2, atMs: tempoAtual }
```

O clique do navegador e o `GameEvent` não são a mesma coisa: o clique inicia a
ação; `App` traduz essa intenção para um evento do domínio do jogo.

### Passo 4: session/api chamam o reducer

`session.ts` encaminha o evento ao core. `game-core/api.ts` chama:

```text
reduceGame(estadoAtual, evento, conteúdo)
```

O reducer é passivo: ele não manda atualizações sozinho. Ele recebe argumentos e
devolve um valor.

### Passo 5: o reducer avalia a resposta

Em `game-core/reducer.ts`, a função de resposta:

- encontra a cidade atual e o plano congelado da rodada;
- valida o índice exibido escolhido;
- compara com o `correctOptionIndex` derivado da ordem embaralhada;
- soma pontos se houver acerto;
- incrementa `hits` se houver acerto;
- registra `true`, `false` ou `null` no histórico;
- devolve a fase `answered-feedback`.

Significado de `outcome`:

```text
true  -> resposta correta
false -> resposta errada
null  -> tempo esgotado sem resposta
```

### Passo 6: o novo estado retorna

```text
reducer -> api -> session -> App
```

`App` chama `setGameState(next)`. Isso informa ao React que existe uma nova
fotografia do jogo.

### Passo 7: React renderiza novamente

React executa `App` e `Quiz` novamente com as props atuais. `Quiz` devolve JSX
de feedback. React compara esse JSX com o anterior e atualiza o DOM.

Fluxo resumido:

```text
clique
-> Quiz chama onAnswer
-> App cria e despacha GameEvent
-> session/api chamam reducer
-> reducer devolve novo GameState
-> App chama setGameState
-> React executa Quiz novamente
-> DOM mostra o feedback
```

## 6. Fluxo de uma partida

```text
menu
-> open-mode-selection (opcional; Home pode ir direto)
mode-selection
-> start(mode)          // inicia a partida na hora
active-round
-> answer ou timeout da rodada
answered-feedback
-> continue
active-round da próxima cidade
-> finish na sexta rodada
result-completed
-> PostMatchJourney       // Clássico/Desafio solo; pode ser pulada
-> Result completo        // o som final toca somente quando este board abre
-> open-mode-selection  // também aceito a partir do result (nav “Modos”)
```

Se o tempo total do Desafio chegar a zero, a fase vira `result-timeout`.

O modo Personalizado solo usa o mesmo `PostMatchJourney` do Clássico e do
Desafio, sem criar posts ou alterar o percurso da câmera. O primeiro post
distribui uma foto representativa de cada cidade em composições próprias para
3, 6 e 9 rodadas; o segundo gera o contador e os marcadores com o mesmo total.
A entrada na jornada move o foco para seu título; ao pular ou concluir a
animação, o foco segue para o título do board completo, para teclado e leitor
de tela não perderem o contexto entre componentes desmontados.
A tentativa também entra em um ranking local próprio da combinação completa de
regras escolhida, sem contaminar os rankings dos presets Clássico e Desafio.
A competição preserva seu fluxo próprio de handoff e placares.

Antes de `active-round`, a sessão congela um plano determinístico por rodada:
cidade, quatro opções embaralhadas e foto inicial. No solo, o perfil local
evita as cidades da partida imediatamente anterior, garante prioridade às
inéditas e depois recupera cidades erradas ou pouco praticadas. A Competição
inicia cada turno sem ler nem gravar esse perfil, pois dois jogadores dividem o
aparelho. Cada cidade possui um pool editorial de seis distratores ativos; três
são sorteados com baixa repetição dentro da mesma partida. O reducer nunca
sorteia durante render, dica ou troca de fotografia.

`startMode` / `openModeSelection` limpam `resultId` da sessão de finalização
para a próxima partida gravar ranking/carimbo de novo. Vitória de resultado
(`hits >= ceil(n/2)`, timeout nunca vence) vive em `isVictoryResult` no
`game-core/rules`.

O `roundIndex` começa em zero:

```text
índice 0 -> rodada 1
índice 5 -> rodada 6
```

A cidade atual é encontrada por:

```text
cityOrder[roundIndex] -> cityId -> objeto completo no conteúdo
```

Ao avançar de rodada, `score`, `hits`, `history` e `cityOrder` continuam.
`roundRemainingMs`, `hintIndex`, `roundPenalty` e `imageIndex` reiniciam.

## 7. Onde localizar cada tipo de mudança

### Interface

Comece em:

- `src/screens/Home.tsx`
- `src/screens/HomePhotoStack.tsx` (pilha clicável e cíclica da Home)
- `src/screens/mode-copy.ts` (copy dos modos + índice/ficha da seleção)
- `src/screens/ModeSelection.tsx` (Clássico, Desafio, Competição, Personalizado)
- `src/screens/CompetitionSetup.tsx`, `CustomSetup.tsx`, `CompetitionHandoff.tsx`,
  `CompetitionSummary.tsx` e `src/competition/` (estado puro da disputa)
- `src/game-core/rules.ts` (`MatchRules`, presets Clássico/Desafio, personalizado)
- `src/screens/Quiz.tsx`
- `src/screens/Result.tsx`
- `src/screens/result-prototype/ResultPrototype.tsx` (comparação descartável,
  somente em desenvolvimento; não substitui o Resultado oficial)
- `src/screens/Collection.tsx`
- `src/screens/ClueScene.tsx`, `src/screens/FetimonOverlay.tsx` e
  `src/screens/FetimonSpot.tsx`
- `src/screens/photo-geometry.ts` para alinhar sobreposições ao recorte real
  produzido por `object-fit: cover`
- o `.module.css` de mesmo nome

Se a pergunta for “qual tela aparece?”, “quais props ela recebe?” ou “qual
callback é chamado?”, veja também `src/app/App.tsx`.

### Arquitetura visual responsiva

O desktop preserva a composição editorial a partir de `62rem`. Entre `42rem` e
`61.999rem`, as telas usam a composição intermediária. Até `42rem`, a
responsabilidade muda por tipo de conteúdo:

- Na Coleção, os capítulos seguem Segredos → Conquistas → Fetimons → Cidades
  descobertas. O Índice da rota mostra as 50 posições com a mesma anatomia de
  cartão: número, selo, nome e rodapé. Descobertas ficam em mata e abrem o
  Caderno; bloqueadas continuam anônimas, creme e sem ação. Somente Fetimons
  encontrados entram na faixa do telefone. Na Home, “Como
  funciona” é o loop
  Observe/Compare/Escolha/Descubra em quatro colunas no desktop e trilho
  vertical no telefone. A Home não lista os quatro modos: o caminho de
  jogo é **Jogar agora** (e o item Modos da navbar), que abre a seleção;
  o card fotográfico é uma pilha clicável que percorre quatro imagens curadas,
  mostra a posição na legenda e remove movimento com
  `prefers-reduced-motion: reduce`;
- Quiz usa rolagem vertical do documento, cabeçalho sticky e fotografia com
  altura visual mínima de `18rem`;
- Resultado mantém ações, resumo e Passaporte abertos, mas recolhe percurso e
  ranking somente por CSS no telefone; os conteúdos continuam no DOM e abertos
  no desktop;
- O protótipo de Resultado inverte essa prioridade para estudo: veredito,
  pontuação, ações e percurso aparecem antes da dobra. No Caderno, veredito e
  rota dividem a abertura, enquanto resumo, carimbo e ranking ficam no rodapé
  compacto. As três direções usam a mesma rota real e os mesmos callbacks, com
  estados visuais `perfect`, `mixed`, `timeout` e `challenge`;
- ModeSelection é um índice dos quatro nomes + uma ficha persistente
  (Clássico pré-selecionado). O nome só inspeciona; o CTA da ficha começa
  ou abre o setup. As tabs respondem a setas, Home e End. Em telas baixas
  a página rola;
- `App.module.css` é responsável pelo shell, safe areas independentes à
  esquerda e à direita e pela diferença entre altura fixa no desktop e altura
  automática no Quiz mobile.

O visualizador de imagem continua sendo modal e restaura o foco no botão que o
abriu. Enquanto o `<dialog>` está ativo, `ImageViewer.tsx` bloqueia a rolagem do
documento; fora dele, o Quiz mobile deixa a página rolar normalmente.

### Carregamento e relógio do Quiz

- `src/app/lazy-screens.ts` é a fronteira das telas tardias. Resultado/jornada,
  Coleção, Créditos, setups e telas da Competição são chunks separados; Home,
  seleção de modo, Quiz e shell continuam no caminho inicial e fora dos
  boundaries de `Suspense`. Cada tela tardia tem boundary próprio com fallback
  visível e estável. O chunk do Resultado começa a baixar ao entrar em qualquer
  rodada ativa, cobrindo também timeout antecipado do Desafio;
- `src/content/asset-loader.ts` entrega ao adapter de prefetch `src`, `srcSet` e
  `sizes`. Assim, o navegador escolhe entre 480, 960 e 1280 px conforme viewport
  e densidade, em vez de baixar sempre o maior AVIF;
- `src/app/use-round-runtime.ts` mantém uma única fonte de `tick`. O scheduler
  de vida longa acorda no máximo a cada 120 ms, ou antes em um deadline de
  rodada, total ou liberação do botão Continuar. Hint, troca de pista e resposta
  atualizam o estado observado sem destruir o timeout. O delta vem somente do
  `clock` e do último tick; o instante absoluto acompanha o evento para o núcleo
  não somar `nowMs` duas vezes;
- `src/styles/global.css` referencia somente os sete WOFF2 publicados em
  `public/fonts/`. Os TTF editáveis ficam em `assets/font-sources/` e não entram
  no artefato web.

O Caderno da Cidade acrescenta uma segunda origem para esse mesmo visualizador.
`Collection.tsx` mantém apenas o ID da cidade selecionada e abre
`CityNotebook.tsx` para carimbos já conquistados. O Caderno usa `<dialog>`
nativo, mostra curiosidade, duas fotografias e atribuições, e permanece aberto
por baixo do `ImageViewer`; por isso, Escape fecha primeiro a fotografia e
somente uma nova ação fecha o Caderno. Cada fechamento devolve o foco ao botão
que abriu a camada correspondente. Em telefones, o Caderno ocupa quase toda a
tela, rola internamente e remove temporariamente a largura mínima do documento
para continuar legível com texto ampliado.

Nos carimbos conquistados do Passaporte MG, o nome da cidade descoberta é o
texto protagonista. O índice numérico, o selo e a ação curta “Abrir caderno”
formam os metadados compactos da vitrine. Cidades bloqueadas repetem essa mesma
estrutura, usando `MG`, “Cidade não descoberta” e “Continue explorando”, sem
revelar o lugar nem abrir o Caderno.
Cidades descobertas usam um selo com as iniciais da cidade (partículas como
“do/da/de” omitidas via `passport-seal.ts`). Cor, rotação e borda são iguais
para todas; só as letras mudam, para nenhuma cidade parecer “mais especial”. A
vitrine preserva `stampIndex`, `stampSeal`, `stampName` e `stampMeta` em todos
os breakpoints. O progresso é reto e estático; a Coleção não usa animação de
entrada nem cascata de cartões.

### Regras do jogo

Comece em:

- `src/game-core/rules.ts` para constantes e fórmulas;
- `src/game-core/reducer.ts` para transições;
- `src/game-core/types.ts` para estados e eventos;
- `src/game-core/selection.ts` para sorteio.

Exemplos:

- pontuação errada: `rules.ts` e função de resposta em `reducer.ts`;
- tela mostra pontuação errada, mas o estado está certo: `Quiz.tsx` ou
  `Result.tsx`;
- fase errada depois de um evento: `reducer.ts`;
- cidade repetida: `selection.ts`.

### Conteúdo

Fontes editoriais:

- `source/files/classic_rounds.json` (rodadas e pools curados de distratores)
- `source/assets/city_images/sources.json`
- imagens originais registradas sob `source/images/`

Pipeline:

- `scripts/content-pipeline.ts`
- `scripts/content-check.mjs`
- `scripts/generate-content.ts`

Derivados utilizados pelo navegador:

- `src/content/generated/content-manifest.json`
- `src/content/generated/attributions.json`
- `public/content/images/`

O pacote de atribuições publicado preserva também o registro de processamento
de cada imagem. A tela de Créditos e o Caderno da Cidade mostram essas
alterações junto de autoria, título, fonte e licença, inclusive quando houve
recorte, redimensionamento ou conversão de formato.

Créditos é uma página de agradecimento, não um painel: equipe ocupa uma cena
ocre com o mascote, ferramentas seguem como lista tipográfica e as fotografias
fecham a página em uma única faixa mata. Somente o disclosure aberto dos 100
registros usa divisórias técnicas. A tela tem apenas o fade curto de entrada e
a revelação funcional da lista.

Não edite os derivados manualmente. Altere a fonte correta e regenere.

### Persistência

- `src/persistence/storage.ts`: interface segura sobre `localStorage`;
- `src/persistence/ranking.ts`: ranking por modo;
- `src/persistence/travel-stamp.ts`: cidades descobertas, usando
  `minasguess_travel_progress_v1`;
- `src/persistence/fetimon-collection.ts`: Fetimons encontrados, usando
  `minasguess_fetimon_collection_v1`;
- `src/persistence/replay-profile.ts`: exposição real das fotos, erros e foto
  inicial por cidade, usando `minasguess_replay_profile_v2`; a leitura migra o
  perfil legado `v1` sem apagar o progresso;
- `src/app/commands/finish-match.ts`: cria uma tentativa canônica e a aplica a
  ranking, carimbo, conquistas, replay e segredos no final. O `App` apenas
  publica os resultados no estado React e coordena competição/áudio.

Não existe backend, login ou banco remoto. Os dados ficam no navegador atual.
Limpar o armazenamento do navegador remove ranking e progresso. A descoberta de
um Fetimon continua válida na sessão mesmo se o `localStorage` falhar, mas pode
ser perdida ao recarregar.

O Passaporte e a Coleção FETIN são conceitos diferentes na persistência. Uma
cidade correta inédita continua sendo o próprio carimbo do Passaporte; não há
um segundo registro de “selo”.

O Caderno não cria persistência nova. `src/content/city-notebook.ts` combina,
em memória, o manifesto e o pacote de atribuições para a cidade escolhida. O
objeto resultante contém somente `id`, nome, curiosidade, de duas a quatro
mídias ordenadas e créditos; o catálogo atual ainda possui duas por cidade.
Perguntas, alternativas e dicas não atravessam essa fronteira.
Carimbos bloqueados continuam no DOM apenas como posições não interativas do
índice de rota. Somente a vitrine de cidades descobertas cria botões e recebe o
conteúdo editorial que abre o Caderno.

### Compartilhamento do Resultado

`src/screens/result-share.ts` possui a regra pura que transforma `GameResult`
em um placar de texto sem spoilers. O histórico usa quadrados verdes, vermelhos
e brancos; não inclui nomes, alternativas, ranking, data ou dados do aparelho.
A URL é sempre a Home pública formada por `window.location.origin` e
`import.meta.env.BASE_URL`, sem query nem hash.

`src/screens/result-share-card.ts` desenha o mesmo placar num cartão PNG
(mascote, acertos, pontuação, título e quadrados). Sem nomes de cidade.
`Result.tsx` tenta gerar o arquivo na hora do clique; se o canvas falhar, o
fluxo segue só com o texto.

A entrega tenta nesta ordem:

```text
navigator.share com arquivo PNG (sem campo url)
-> navigator.share só com texto
-> navigator.clipboard.writeText
-> textarea somente leitura para seleção manual
```

O share com PNG não manda `url` à parte: no WhatsApp e no Copiar do
sistema isso virava o cartão + a imagem OG do site. O link da Home vai só
no texto da legenda.

`AbortError` representa cancelamento voluntário e encerra silenciosamente o
fluxo. Outras falhas tentam o próximo nível. Esse estado é temporário e não
altera replay, retorno à Home, ranking, carimbo ou qualquer regra da partida.

### Compartilhamento do carimbo

`src/screens/city-share.ts` e `city-share-card.ts` montam o share de uma
cidade **já descoberta**, a partir do Caderno. O texto e o PNG levam o nome
dessa cidade, a curiosidade e o selo. A entrega reusa `deliverResultShare`,
então o arquivo também omite `url`. Cidade bloqueada não abre Caderno e não
pode ser compartilhada.

### Áudio

- `src/audio/manifest.ts` relaciona cada cue semântico aos oito efeitos
  derivados publicados em `public/audio/`;
- `src/audio/browser-adapter.ts` desbloqueia o áudio após interação, impede o
  mesmo `cueId` de tocar duas vezes e reproduz o arquivo correspondente;
- `src/app/App.tsx` escolhe os cues de navegação, seleção, transição e resposta;
  `src/app/use-user-audio.ts` cuida do desbloqueio por interação, descarte
  seguro em StrictMode e sufixo de ocorrência único. `use-round-runtime.ts`
  emite o timeout da rodada;
- `src/app/commands/finish-match.ts` escolhe e devolve o efeito final: suspense para
  timeout, trombone de derrota para zero a dois acertos e aplauso da plateia
  para três a seis acertos;
- `src/app/App.tsx` guarda esse cue durante a jornada cinematográfica e só o
  envia ao adapter depois que o board completo do Resultado entra na tela;
- `src/screens/Result.tsx` decide o tratamento visual pelo mesmo limite:
  vitória recebe confetti decorativo e derrota recebe um breve balanço do
  placar e do marcador. `Result.module.css` desativa esses movimentos quando o
  navegador pede movimento reduzido.

O áudio não decide pontuação nem altera a partida. Ele apenas reage a eventos e
resultados já calculados pelo núcleo.

#### Como funciona a mudança de vitória e derrota final

A implementação separa quatro responsabilidades. Essa divisão é importante
porque permite trocar um som ou uma animação sem mexer na regra que calcula a
pontuação.

| Responsabilidade | Arquivo | O que mudou |
| --- | --- | --- |
| Preparar os MP3 publicados | `scripts/audio-sync.mjs` | O aplauso externo gera `mg_audio_vitoria_final.mp3`; o trombone externo gera `mg_audio_derrota_final.mp3` (~5,2 s com fade-out longo em curva exp a partir de ~1,7 s; a fonte CC0 permanece em `assets/audio-sources/`). O script recodifica para MP3 96 kbps e remove derivados fora da lista oficial. |
| Relacionar intenção e arquivo | `src/audio/manifest.ts` | `finalVictory` aponta para o aplauso e `finalDefeat` aponta para o trombone. Os cues curtos de acerto e erro continuam separados. |
| Escolher o som do resultado | `src/app/commands/finish-match.ts` | Timeout usa `suspenseDefeat`; uma partida concluída com pelo menos metade das respostas corretas usa `finalVictory`; abaixo disso usa `finalDefeat`. |
| Mostrar o tratamento visual | `src/screens/Result.tsx` e `Result.module.css` | Vitória renderiza confetti; derrota troca o marcador para `×` e anima brevemente o placar; timeout não recebe nenhum dos dois tratamentos. |

Com seis rodadas, `Math.ceil(6 / 2)` resulta em `3`. Portanto:

```text
timeout               -> suspense, sem confetti
partida com 0–2 acertos -> trombone + balanço de derrota
partida com 3–6 acertos -> aplauso + confetti
```

O caminho do som final é:

```text
reducer termina a partida e produz GameResult
-> App reconhece a fase de resultado
-> finishMatch recebe o GameResult
-> resultCue observa status, hits e total de cidades
-> retorna finalVictory, finalDefeat ou suspenseDefeat
-> Clássico/Desafio exibem PostMatchJourney
-> ResultExperience abre o board completo
-> App libera o cue pendente
-> browser-adapter consulta CUE_MAP
-> navegador reproduz o MP3
```

`App` usa o identificador `result:<resultId>` ao pedir a reprodução.
O adapter deduplica esse identificador para o efeito não tocar novamente caso
React execute o fluxo de finalização mais de uma vez.

O confetti não é um vídeo nem uma biblioteca externa. `Result.tsx` possui uma
lista determinística de partículas. Cada item define posição horizontal,
atraso e duração (queda mais longa, cerca de 3–4 s, e burst mais denso). React
cria os elementos decorativos somente na vitória, e o CSS aplica queda,
rotação, cores da paleta e variações de deslocamento.

O adapter de áudio toca todos os cues em volume fixo `0.42` (antes `0.7`) para
os efeitos curtos e finais não soarem agressivos no navegador.

Dois detalhes impedem que essa decoração atrapalhe o uso:

- `aria-hidden="true"` evita que leitores de tela anunciem partículas sem
  significado;
- `pointer-events: none` impede que a camada sobreposta bloqueie botões.

Na derrota, React não cria confetti. A classe `defeat` ativa duas animações CSS
curtas: `defeat-settle` move e estabiliza o bloco da pontuação, enquanto
`defeat-mark` balança o marcador `×`. Se o sistema operacional ou navegador
estiver configurado para reduzir movimento, a media query
`prefers-reduced-motion: reduce` remove confetti e essas animações.

Esta mudança não alterou:

- cálculo de pontos, acertos ou bônus no `game-core`;
- ranking, carimbo de viagem ou histórico;
- efeitos curtos tocados durante cada rodada;
- a decisão de manter o jogo sem música e sem botão próprio de mute.

Existe uma duplicação intencional a observar: `finish-match.ts` usa o limite de
metade dos acertos para escolher o áudio, e `Result.tsx` usa o mesmo limite para
escolher o visual. Se a definição de vitória mudar, os dois pontos e seus testes
precisam ser atualizados juntos. Uma futura refatoração pode extrair essa
classificação para uma função compartilhada quando houver uma segunda regra ou
outro consumidor que justifique a abstração.

## 8. Como os testes verificam o jogo

Testes não provam ausência de bugs. Cada camada responde a uma pergunta
diferente.

### TypeScript

```bash
npm run typecheck
```

Verifica incompatibilidades de tipos, propriedades ausentes, estados
impossíveis e vários acessos inseguros. Não executa a partida.

### ESLint

```bash
npm run lint
```

Procura padrões problemáticos, variáveis inutilizadas e uso incorreto de hooks.
Não valida a regra de pontuação.

### Testes unitários e de integração leve

```bash
npm run test:run
```

Mapa atual:

- `game-core/game-core.test.ts`: fases, sorteio, pontuação, dicas, timers,
  timeout, replay e guardas;
- `app/session.test.ts`: conexão entre sessão e núcleo;
- `app/App.test.tsx`: integração React, navegação, áudio, partida, persistência,
  replay, Home e descoberta de Fetimon;
- `app/commands/finish-match.test.ts`: ranking, carimbo, conquistas, replay,
  segredos, áudio e idempotência;
- `content/content.test.ts`: contrato de 50 cidades, 100 imagens e atribuições;
- `content/city-notebook.test.ts`: cidade, duas a quatro imagens em ordem, créditos,
  ausência de spoilers e erros de vínculo editorial;
- `persistence/persistence.test.ts`: dados antigos, inválidos, ordenação e
  falhas de storage;
- `persistence/fetimon-collection.test.ts`: normalização, deduplicação,
  indisponibilidade de storage e persistência entre instâncias;
- `screens/FetimonFeedback.test.tsx`: comprovante novo, confirmação repetida,
  segredo incorporado e tempos de leitura do feedback contextual;
- `audio/browser-adapter.test.ts`: desbloqueio, mapeamento e deduplicação;
- `screens/Credits.test.tsx`: crédito da equipe;
- `screens/result-share.test.ts`: texto de Clássico e Desafio, timeout, URL,
  arquivo PNG quando o navegador aceita `files`, e cadeia Web Share,
  clipboard, cancelamento e seleção manual;
- `screens/result-share-card.test.ts`: cartão sem nomes de cidade;
- `screens/Result.test.tsx`: efeitos finais, painéis mobile, compartilhamento e
  callbacks preservados;
- `screens/Collection.test.tsx`: cartões, bloqueio sem revelação, Caderno,
  visualizador aninhado e restauração de foco;
- `test/architecture.test.ts`: presença de camadas, independência do Construct
  e inspeção de todos os arquivos produtivos do `game-core` contra imports de
  React/camadas web e globals do navegador;
- `test/setup.ts`: adapters mínimos de Canvas e mídia no jsdom. Eles preservam
  o fallback sem renderização dos unitários; Canvas e reprodução reais ficam
  para o Playwright.

O guard arquitetural protege as dependências mais críticas, mas não substitui
revisão de design nem prova automaticamente que toda abstração é adequada.

### Testes E2E com Playwright

```bash
npm run test:e2e
```

Eles abrem a aplicação em um navegador e interagem como uma pessoa:

- `classic.spec.ts`: seis rodadas, resultado, replay e Home;
- `challenge.spec.ts`: fluxo do Desafio e timeouts;
- `all-cities-content.spec.ts`: todas as 50 cidades e seus conteúdos;
- `accessibility.spec.ts`: verificações estruturais Axe, inclusive Caderno,
  visualizador aberto e fallback manual;
- `cross-browser.spec.ts`: Firefox e WebKit;
- `image-viewer.spec.ts`: visualizador, zoom, fechamento e crédito;
- `collection.spec.ts`: descoberta, foco, persistência, Caderno, fotografia
  ampliada, texto a 200%, Coleção responsiva e exclusão no Desafio;
- `result-share.spec.ts`: payload nativo sem spoilers, clipboard, cancelamento,
  seleção manual, alvos de toque e limite de altura mobile;
- `mobile-experience.spec.ts`: Home compacta e suas três faixas, telas baixas,
  fotografia e cabeçalho sticky do Quiz, expansão do Resultado, matrizes da
  Coleção, limites de altura, ausência de overflow horizontal e ampliação de
  texto;
- `App.test.tsx`: também protege a repetição dos efeitos depois de
  `Jogar novamente`;
- `photo-geometry.test.ts`: protege o alinhamento entre foto recortada e plano
  dos Fetimons;
- demais specs: Home, marca, responsividade e capturas visuais.

E2E é mais próximo do uso real, mas é mais lento e ainda não substitui teste
manual em aparelho real.

### Conteúdo e áudio

```bash
npm run content:check
npm run audio:check
```

Esses comandos verificam paridade com as fontes versionadas em `source/` e a
integridade dos derivados.

### Gate local completo

```bash
npm run qa:local
```

Esse gate cobre a aplicação web independente. O validador do Construct pertence
ao repositório histórico separado e não é requisito para evoluir esta versão.

## 9. Como revisar uma implementação feita por agente

O agente implementa e valida antes de ensinar a mudança. A revisão de ownership
acontece no handoff, sem interromper o fluxo de desenvolvimento.

Depois de qualquer mudança, Lucas deve conseguir responder:

1. Qual comportamento mudou?
2. Quais arquivos foram alterados?
3. Por que a mudança pertence a esses arquivos?
4. Qual é o novo fluxo de evento e estado?
5. Quais testes protegem esse comportamento?
6. O que ainda pode dar errado?

Se uma explicação não responder isso, ela ainda não transfere ownership.

## 10. Checklist rápido para apresentação

Antes de apresentar, saber explicar sem decorar código:

- por que o projeto saiu do Construct para web;
- diferença entre TypeScript, React, `.ts`, `.tsx` e JSX;
- fluxo `Quiz -> App -> session/api -> reducer -> App -> React`;
- diferença entre estado e evento;
- onde ficam interface, regras, conteúdo e persistência;
- por que não existe backend;
- diferença entre typecheck, unitário e E2E;
- quais partes foram fortemente assistidas por IA;
- uma limitação ou risco atual sem tentar escondê-lo.

## 11. Registro contínuo de implementações

Agentes devem acrescentar entradas curtas e factuais. Não copiar diffs inteiros.
Se uma mudança alterar um fluxo descrito acima, atualizar também a seção
correspondente.

### Modelo

```text
### AAAA-MM-DD — Nome curto

- Comportamento:
- Arquivos:
- Fluxo:
- Validação:
- Riscos ou limites:
```

As entradas abaixo anteriores à separação preservam caminhos históricos. O
material de pesquisa citado em `research/` foi congelado em
`FariaDev/MinasGuess-Construct-Archive`, dentro de `archive/web-research/`; ele
não integra o código ativo deste repositório.

### 2026-07-25 — Criação do guia de ownership

- Comportamento: nenhuma mudança no jogo; documentação de arquitetura,
  aprendizado e validação consolidada, com fluxo obrigatório de implementação
  antes da explicação.
- Arquivos: `GUIA_DE_OWNERSHIP.md` e regras de continuidade em `AGENTS.md`.
- Fluxo: documentado o caminho de resposta, fases, conteúdo, persistência e
  testes.
- Validação: revisão de links, caminhos, comandos e diff documental.
- Riscos ou limites: o guia é uma fotografia do código atual e deve ser
  atualizado junto com futuras implementações.

### 2026-07-25 — Wordmark estável nas navbars

- Comportamento: a assinatura `MinasGuess` permanece visível ao passar o mouse,
  focar ou pressionar a marca; a navbar não troca mais o texto pelo monograma.
- Arquivos: `src/brand/Brand.tsx`, `src/brand/Brand.module.css` e
  `tests/e2e/brand.spec.ts`.
- Fluxo: todas as telas que usam `BrandNavbarMark` recebem o mesmo wordmark
  estático, enquanto `BrandMonogram` continua disponível para usos próprios.
- Validação: teste E2E de marca ajustado para proteger a estabilidade visual,
  além dos gates web executados após a mudança.
- Riscos ou limites: a preferência estética entre wordmark isolado e monograma
  acompanhado de texto continua sendo uma decisão de marca, não de correção.

### 2026-07-25 — Remoção da música de fundo atual

- Comportamento: a aplicação não inicia nem mantém música no menu ou durante a
  partida; cliques e efeitos de resposta e resultado continuam disponíveis.
- Arquivos: `src/audio/manifest.ts`, `src/audio/browser-adapter.ts`,
  `src/app/App.tsx`, testes de áudio e aplicação, `scripts/audio-sync.mjs`,
  `README.md` e o derivado removido de `public/audio/`.
- Fluxo: interações ainda desbloqueiam áudio no navegador e enviam cues
  semânticos ao adapter, mas não existe mais uma operação de música em loop.
- Validação: testes do adapter e da aplicação, `audio:check` e gates gerais
  executados após a mudança.
- Riscos ou limites: ainda não existe uma música substituta; os efeitos finais
  atuais cobrem timeout e vitória perfeita, mas não todos os resultados.

### 2026-07-25 — Protótipos musicais gratuitos

- Comportamento: nenhuma mudança no jogo; três direções instrumentais foram
  compostas no Strudel e exportadas para comparação antes da integração.
- Arquivos: `research/audio-prototypes/`, com fontes reproduzíveis e WAVs de
  audição, além da pesquisa em `research/free-music-and-sfx-tools.md`.
- Fluxo: o código de cada composição é aberto no Strudel, validado em reprodução
  e exportado como WAV; somente uma futura escolha aprovada poderá entrar em
  `public/audio/` e no manifesto da aplicação.
- Validação: as três fontes chegaram ao estado de reprodução sem erro no
  Strudel; os WAVs foram conferidos com `ffprobe` como PCM estéreo, 48 kHz e 16
  bits.
- Riscos ou limites: são rascunhos sem mixagem, normalização ou fechamento de
  loop final, e a avaliação estética ainda depende de escuta humana.

### 2026-07-25 — Protótipo musical estruturado

- Comportamento: nenhuma mudança no jogo; a direção musical `09` é uma
  composição original de 37,5 segundos, sem bateria, organizada em intro, tema
  A, variação, tema B, retorno e saída. A referência foi ampliada para a
  linguagem eletrônica minimalista de C418 sem reproduzir uma faixa específica.
- Arquivos: fonte reproduzível `09-mapa-em-movimento.strudel.js`, três renders
  WAV versionados e instruções em `research/audio-prototypes/`.
- Fluxo: baixo saw filtrado, subgrave triangle, arpejos pulse/square, leads e uma
  resposta FM semelhante a celesta criam ritmo por movimento melódico; o
  Strudel exporta cada ajuste com nome novo, e somente uma escolha aprovada
  poderá entrar em `public/audio/` e no manifesto da aplicação.
- Validação: reprodução e três exportações completas sem erros no Strudel; o
  `v3` foi conferido como PCM estéreo, 48 kHz, 16 bits e 37,5 segundos, com
  volume médio de -25,5 dB e pico de -6,8 dB; validador central encerrado com
  `VALIDATION_OK`.
- Riscos ou limites: a avaliação estética continua humana; os timbres descritos
  como Moog ou celesta são aproximações sintetizadas, e a faixa ainda não tem
  fechamento de loop nem integração com a partida.

### 2026-07-25 — Direção musical orgânica e mais animada

- Comportamento: nenhuma mudança no jogo; a direção `10` abandona a estética
  retrô da `09` e propõe 46,4 segundos de piano e síntese macia a cerca de 124
  BPM, com groove leve e bateria não dominante.
- Arquivos: fonte reproduzível `10-janela-aberta.strudel.js`, render recomendado
  `minasguess-10-janela-aberta-v2.wav` e instruções em
  `research/audio-prototypes/`.
- Fluxo: piano elétrico por FM, piano, pad e baixo formam a música; uma pulsação
  grave de seno e ruído agudo filtrado entram discretamente no trecho central.
  O WAV continua apenas em pesquisa até Lucas aprovar uma direção.
- Validação: reprodução e exportação completas sem erro novo no Strudel; WAV
  conferido como PCM estéreo, 48 kHz, 16 bits e 46,4 segundos, com volume médio
  de -22,6 dB e pico de -5,8 dB.
- Riscos ou limites: gosto musical depende de escuta humana; o sample de piano
  do Strudel ainda exige confirmação de licença ou substituição antes de
  publicação, e a faixa não tem fechamento de loop nem integração com o jogo.

### 2026-07-25 — Microdireções editáveis no GarageBand

- Comportamento: nenhuma mudança no jogo; três trechos de 11,9 a 12 segundos
  isolam direções orgânica, eletrônica e híbrida para descobrir a identidade
  musical antes de desenvolver uma faixa completa.
- Arquivos: gerador `15-direcoes-garageband.midi.js`, três fontes `.mid`, três
  projetos em `research/audio-prototypes/garageband-projects/`, exports brutos e
  cópias `review-v1` em `research/audio-prototypes/renders/`.
- Fluxo: o gerador cria faixas MIDI separadas; o GarageBand converte os programas
  em instrumentos editáveis e exporta WAV; as cópias de revisão igualam o pico e
  limitam a audição a 12 segundos. Nenhum arquivo entra em `public/audio/`.
- Validação: os três MIDIs foram reconhecidos como Standard MIDI format 1; os
  projetos abriram com três instrumentos cada; os WAVs de revisão são PCM
  estéreo, 44,1 kHz e 16 bits, com pico de -3,1 dB e durações de 11,9, 12 e 12
  segundos.
- Riscos ou limites: a escolha continua estética e humana; nenhuma direção foi
  aprovada, mixada como faixa final, preparada para loop ou integrada ao jogo.

### 2026-07-25 — Mapa em movimento sem camada ambiente

- Comportamento: nenhuma mudança no jogo; a revisão `v2` da direção B mantém
  piano FM e baixo, mas remove completamente a região `Pad quente`.
- Arquivos: novo projeto
  `research/audio-prototypes/garageband-projects/15b-mapa-em-movimento-sem-ambiente.band`,
  novo export bruto e nova cópia de 12 segundos em
  `research/audio-prototypes/renders/`; a `review-v1` foi preservada.
- Fluxo: a região do pad foi apagada somente da cópia do projeto; o GarageBand
  exportou o WAV bruto, e a cópia de revisão recebeu -3 dB e fade final curto.
- Validação: WAV de revisão PCM estéreo, 44,1 kHz, 16 bits, 12 segundos, volume
  médio de -20,5 dB e pico de -3,1 dB; validação geral do projeto executada.
- Riscos ou limites: a direção ainda depende de aprovação por escuta e não foi
  preparada para loop, finalizada como música completa ou integrada ao jogo.

### 2026-07-25 — Mapa na estrada com timbres naturais

- Comportamento: nenhuma mudança no jogo; a direção `16` desenvolve a ideia da
  B sem ambiente em 12 compassos e 23,7 segundos, mantendo o groove rápido com
  uma variação melódica na segunda metade.
- Arquivos: novo gerador `16-mapa-na-estrada.midi.js`, novo MIDI, projeto
  GarageBand em `research/audio-prototypes/garageband-projects/16-mapa-na-estrada.band`
  e exports bruto e `review-v1` em `research/audio-prototypes/renders/`.
- Fluxo: o gerador cria pistas separadas de violão, baixo e quatro ataques de
  madeira; o GarageBand as mapeia para `Acoustic Guitar`,
  `Upright Studio Bass` e `SoCal`; o WAV de revisão recebe -3 dB e fade curto.
- Validação: MIDI reconhecido como Standard MIDI format 1 com quatro tracks;
  projeto aberto a 124 BPM com três instrumentos; WAV de revisão PCM estéreo,
  44,1 kHz, 16 bits, 23,7 segundos, média de -20,6 dB e pico de -3,1 dB.
- Riscos ou limites: a articulação ainda vem de instrumentos virtuais e depende
  de aprovação por escuta; não existe mix final, fechamento de loop ou
  integração com o jogo.

### 2026-07-25 — Mapa em movimento estendido nos timbres originais

- Comportamento: nenhuma mudança no jogo; a direção `17` estende a B sem
  ambiente para 12 compassos e 23,8 segundos, mantendo a instrumentação e a
  grade rítmica que funcionaram no trecho curto.
- Arquivos: novo gerador `17-mapa-em-movimento-estendido.midi.js`, novo MIDI,
  projeto GarageBand em
  `research/audio-prototypes/garageband-projects/17-mapa-em-movimento-estendido.band`
  e exports bruto e `review-v1` em `research/audio-prototypes/renders/`.
- Fluxo: a primeira metade conserva a frase da B; a segunda altera somente as
  alturas sobre os mesmos quatro ataques regulares por compasso; o GarageBand
  mapeia as duas pistas para `FM Piano` e `Metro Bass`.
- Validação: MIDI reconhecido como Standard MIDI format 1 com três tracks;
  projeto aberto a 128 BPM com dois instrumentos; WAV de revisão PCM estéreo,
  44,1 kHz, 16 bits, 23,8 segundos, média de -20,4 dB e pico de -3,1 dB.
- Riscos ou limites: a extensão ainda depende de aprovação por escuta; não
  existe mix final, fechamento de loop ou integração com o jogo.

### 2026-07-25 — Progressão após a introdução aprovada

- Comportamento: nenhuma mudança no jogo; a direção `18` preserva literalmente
  os 12 compassos da direção `17` como introdução e acrescenta uma seção A de
  12 compassos com progressão harmônica explícita.
- Arquivos: novo gerador `18-mapa-em-movimento-progressao.midi.js`, novo MIDI,
  projeto GarageBand em
  `research/audio-prototypes/garageband-projects/18-mapa-em-movimento-progressao.band`
  e exports bruto e `review-v1` em `research/audio-prototypes/renders/`.
- Fluxo: os mesmos `FM Piano` e `Metro Bass`, a 128 BPM, atravessam
  `D → A/C# → Bm → G → D/F# → Em → G → A` e depois
  `D → Bm → G → A`; o segundo ataque do baixo da seção A cai no terceiro tempo
  para reforçar o pulso, e o último Lá prepara o retorno a Ré.
- Validação: MIDI reconhecido como Standard MIDI format 1 com três tracks;
  projeto aberto no GarageBand com dois instrumentos, 128 BPM e metrônomo
  desligado; WAV bruto PCM estéreo, 44,1 kHz, 16 bits e 47,55 segundos; revisão
  PCM estéreo de 26,25 segundos, média de -20,4 dB e pico de -3,1 dB.
- Riscos ou limites: a progressão depende de aprovação por escuta e ainda não
  possui mix final nem fechamento de loop; nenhum áudio foi integrado à
  aplicação.

### 2026-07-25 — Progressão com crescimento de instrumentação

- Comportamento: nenhuma mudança no jogo; a direção `19` usa os 12 compassos da
  direção `17` como introdução e acrescenta violão e percussão somente na seção
  de progressão.
- Arquivos: novo gerador `19-mapa-em-movimento-cresce.midi.js`, novo MIDI,
  projeto GarageBand em
  `research/audio-prototypes/garageband-projects/19-mapa-em-movimento-cresce.band`
  e exports bruto e `review-v1` em `research/audio-prototypes/renders/`.
- Fluxo: `FM Piano` e `Metro Bass` continuam da introdução à seção A; no
  compasso 13, `Acoustic Guitar` passa a sustentar dois acordes por compasso,
  sem assumir a melodia, e `SoCal` toca somente bumbo no primeiro tempo e aro no
  terceiro. Todos os ataques estruturais permanecem presos à grade.
- Validação: MIDI reconhecido como Standard MIDI format 1 com cinco tracks;
  projeto aberto no GarageBand a 128 BPM com quatro instrumentos e metrônomo
  desligado; WAV bruto PCM estéreo, 44,1 kHz, 16 bits e 47,47 segundos; revisão
  PCM estéreo de 26,25 segundos, média de -20,8 dB e pico de -3,1 dB.
- Riscos ou limites: timbre, balanço e adequação estética dos novos instrumentos
  ainda dependem de aprovação humana; não existe mix final, fechamento de loop
  ou integração com a aplicação.

### 2026-07-25 — Retorno ao arranjo de Passos largos no BandLab

- Comportamento: nenhuma mudança no jogo; a direção `20` combina quatro
  compassos baseados no começo da direção `17` com o corpo completo da direção
  `14`, descartando a progressão e os instrumentos das tentativas `18` e `19`.
- Arquivos: novo gerador
  `20-passos-largos-com-abertura.bandlab.midi.js`, novo MIDI e exports bruto e
  `review-v1` em `research/audio-prototypes/renders/`; projeto editável salvo no
  BandLab com ID `4a3451e9-8cd1-4844-b6de-ca8abb2248f0`.
- Fluxo: piano FM e baixo macio fazem a abertura; no quinto compasso entram
  violão de acordes abertos e baixo em fundamental/quinta, enquanto o piano
  elétrico começa somente dois compassos depois. O arranjo inteiro permanece a
  120 BPM e não usa bateria.
- Validação: MIDI reconhecido como Standard MIDI format 1 com seis tracks;
  importação corrigida e conferida visualmente até o compasso 16 no BandLab;
  WAV bruto PCM estéreo, 44,1 kHz, 16 bits e 32,15 segundos; revisão PCM estéreo
  de 28 segundos, média de -19,4 dB e pico de -3,1 dB.
- Riscos ou limites: a transição entre os dois conjuntos de timbres ainda
  depende de aprovação por escuta; não existe mix final, fechamento de loop ou
  integração com a aplicação.

### 2026-07-25 — Jogo somente com efeitos sonoros

- Comportamento: a pesquisa musical foi encerrada sem integração; o botão de
  ativar ou desativar som foi removido de todas as telas, e os efeitos continuam
  tocando após a primeira interação do navegador.
- Arquivos: `src/app/App.tsx`, `src/audio/`, componentes de `src/screens/`,
  testes de aplicação e áudio, e o histórico em
  `research/audio-prototypes/README.md`.
- Ferramenta: os rascunhos históricos foram preservados somente no repositório
  de arquivo e deixaram de fazer parte do escopo do ESLint da aplicação.
- Fluxo: a interação desbloqueia o áudio, `App` envia um cue semântico e o
  adapter resolve e toca o efeito; não existe música, estado de mute nem
  preferência de áudio no `localStorage`.
- Validação: typecheck, testes direcionados de aplicação e adapter, gates web e
  validador central executados após a mudança.
- Riscos ou limites: sem controle de mute próprio, o volume ou silêncio dos
  efeitos passa a depender dos controles do navegador e do sistema operacional.

### 2026-07-25 — Cobertura sonora completa da partida

- Comportamento: seleção de modo, entrada na partida e avanço entre rodadas
  passam a usar seus cues próprios; toda partida encerrada recebe um efeito
  compatível com timeout, faixa de acertos ou resultado perfeito.
- Arquivos: `scripts/audio-sync.mjs`, `src/audio/manifest.ts`,
  `src/app/App.tsx`, `src/app/commands/finish-match.ts`, testes relacionados,
  `README.md` e os sete derivados em `public/audio/`.
- Fluxo: `App` ou `finishMatch` emite um cue semântico com identificador único;
  o adapter deduplica, consulta o manifesto e reproduz o MP3 derivado do WAV
  mestre em `source/files/`; `audio:sync` diferencia os mestres curtos
  idênticos com afinação mais alta na seleção e cauda filtrada na transição.
- Validação: `audio:sync` gerou sete arquivos; `audio:check`, typecheck, build,
  lint, 46 testes Vitest e 180 testes E2E passaram, com 12 casos pulados
  intencionalmente pela matriz.
- Riscos ou limites: os sete WAVs mestres foram reaproveitados como aprovados;
  gosto, volume percebido e equilíbrio entre efeitos ainda exigem escuta em
  aparelho real.

### 2026-07-25 — Trombone exclusivo da derrota final

- Comportamento: partidas concluídas com zero a dois acertos usam o
  `wah wah sad trombone`; erros durante as rodadas continuam com a derrota
  curta e timeouts continuam com suspense.
- Arquivos: fonte e licença em `assets/audio-sources/`, derivado
  `public/audio/mg_audio_derrota_final.mp3`, `scripts/audio-sync.mjs`,
  `src/audio/manifest.ts`, `src/app/commands/finish-match.ts`, teste de
  finalização e documentação.
- Fluxo: `finishMatch` emite `finalDefeat`; o manifesto aponta esse cue somente
  para o trombone externo CC0, enquanto `selectDefeat` permanece ligado ao
  efeito curto próprio.
- Validação: fonte e derivado conferidos com FFprobe; `audio:sync`,
  `audio:check`, typecheck, build, lint e 46 testes Vitest passaram; a matriz
  E2E terminou com 179 casos verdes, 12 pulados e um flake de fonte no
  ultrawide, que passou ao ser repetido isoladamente.
- Riscos ou limites: o efeito dura 5,2 segundos e ainda depende de escuta no
  contexto real; a nova vitória final continua pendente de escolha humana.

### 2026-07-25 — Vitória com aplauso e resultado com efeitos visuais

- Comportamento: partidas concluídas com três a seis acertos usam o aplauso
  `Voice_Crowd_Small_Expression_Applause_Cheer_Stereo` e exibem confetti;
  derrotas com zero a dois mantêm o trombone e recebem um breve efeito de queda
  e balanço no placar. Timeout permanece separado e sem confetti.
- Arquivos: fonte e licença em `assets/audio-sources/`, derivado
  `public/audio/mg_audio_vitoria_final.mp3`, sincronização e manifesto de áudio,
  `finish-match.ts`, `Result.tsx`, `Result.module.css`, testes e documentação.
- Fluxo: `finishMatch` converte o resultado já calculado em `finalVictory` ou
  `finalDefeat`; o manifesto aponta para o MP3 correspondente. Em paralelo, a
  tela `Result` classifica o mesmo total de acertos e renderiza apenas o efeito
  visual pertinente, sem capturar cliques nem alterar a pontuação.
- Validação: `audio:sync`, `audio:check`, typecheck, testes direcionados, gates
  web e validador central executados após a mudança.
- Riscos ou limites: volume percebido, duração e intensidade do confetti ainda
  dependem de avaliação humana no navegador e nos alto-falantes finais.

### 2026-07-26 — Explicação de ownership dos efeitos finais

- Comportamento: nenhuma mudança adicional no jogo; a implementação já
  entregue de aplauso, trombone, confetti e animação de derrota foi explicada
  em detalhe na seção de áudio.
- Arquivos: somente `GUIA_DE_OWNERSHIP.md`.
- Fluxo: documentadas as fronteiras entre `audio-sync`, manifesto, comando de
  finalização, adapter de áudio e tela de resultado.
- Validação: caminhos, nomes de cues, limite de acertos, acessibilidade,
  movimento reduzido e testes foram comparados com o código atual; verificação
  de whitespace executada após a edição.
- Riscos ou limites: o limite de vitória ainda é expresso tanto em
  `finish-match.ts` quanto em `Result.tsx` e deve permanecer sincronizado.

### 2026-07-26 — Separação definitiva entre web e Construct

- Comportamento: nenhuma regra do jogo mudou; a versão web passou a ser um
  repositório autônomo e a única implementação ativa, enquanto o Construct e as
  pesquisas históricas foram congelados em um repositório privado separado.
- Arquivos: fontes independentes em `source/`, scripts de conteúdo e áudio,
  verificador de release, documentação da raiz, workflow de CI e teste de
  arquitetura.
- Fluxo: `source/` guarda rodadas, metadados, imagens originais e WAVs mestres;
  os scripts validam ou geram os manifestos e assets derivados usados por
  `src/` e `public/`, sem acessar diretórios acima da raiz do repositório.
- Validação: paridade dos arquivos-fonte, conteúdo, áudio, TypeScript, lint,
  Vitest, build, metadados de release e E2E são executados no próprio
  repositório web.
- Riscos ou limites: os dois repositórios privados e a prova em clone remoto
  limpo foram concluídos; testes verdes não substituem a revisão manual em
  Safari e aparelhos reais.

### 2026-07-26 — Coleção FETIN e avisos de descobertas

- Comportamento: Lobino, Tourelo e Capirina aparecem como PNGs sobrepostos
  somente à segunda pista configurada do modo Clássico, somem após a descoberta
  e passam a integrar uma Coleção local junto às 30 posições do Passaporte MG.
  Fetimons e novos carimbos geram avisos globais enfileirados.
- Arquivos: catálogo em `src/collectibles/`, persistência em
  `src/persistence/fetimon-collection.ts`, componentes `ClueScene`,
  `FetimonSpot`, `Collection`, `CollectionNotice`, integrações em `App`, `Home`,
  `Quiz`, `ImageViewer` e `Result`, PNGs em `public/collectibles/fetimons/` e
  testes correspondentes.
- Fluxo: `ClueScene` relaciona o `assetId` da fotografia ao posicionamento; o
  clique persiste imediatamente a descoberta, reutiliza
  `selectVictory`, atualiza o snapshot e enfileira o aviso. A finalização
  idempotente da partida continua sendo a única responsável por novos carimbos
  e fornece o snapshot atualizado à Coleção.
- Validação: `content:check`, `audio:check`, typecheck, build, lint, 61 testes
  Vitest e o gate completo com 189 testes E2E passaram; 28 casos foram pulados
  intencionalmente pela matriz de projetos. Coleção e mascotes foram revisados
  em desktop, mobile, pista normal e visualizador ampliado.
- Riscos ou limites: os posicionamentos são percentuais e podem exigir ajuste
  fino após observação em aparelhos reais; a coleção é exclusiva do navegador
  e desaparece quando seu armazenamento é limpo.

### 2026-07-26 — Fetimons mais integrados às fotografias

- Comportamento: os três Fetimons ficaram visualmente menores e foram
  reposicionados junto às linhas da nave, dos galhos e da sombra do túnel. No
  layout compacto, cada um recebe uma âncora própria para não disputar espaço
  com os controles sobre a fotografia.
- Arquivos: `src/collectibles/catalog.ts`, `src/screens/FetimonSpot.tsx`,
  `src/screens/FetimonSpot.module.css` e este guia.
- Fluxo: o catálogo separa a largura clicável da escala visível da arte; o
  botão continua com no mínimo 44 × 44px, enquanto o PNG integral pode ocupar
  uma área menor dentro dele. As âncoras compactas entram abaixo de `42rem`.
- Validação: revisão visual das três fotografias, Quiz desktop, mobile de
  360 × 740 e visualizador; build, lint e 61 testes Vitest passaram, além dos
  quatro fluxos aplicáveis de `collection.spec.ts` em desktop e mobile.
- Riscos ou limites: a percepção de dificuldade continua subjetiva e deve ser
  confirmada com pessoas que ainda não conhecem os esconderijos.

### 2026-07-26 — Áudio de revanche e geometria dos Fetimons

- Comportamento: efeitos acionados por interação voltam a tocar normalmente
  depois de `Jogar novamente`; Fetimons acompanham o tamanho e o deslocamento
  reais da foto com `cover`, sem ficar presos ao percentual do quadro
  recortado. As âncoras compactas foram movidas para a nave, o banco sob as
  árvores e o interior do túnel.
- Arquivos: `src/app/App.tsx`, `src/app/App.test.tsx`,
  `src/screens/ClueScene.tsx`, `src/screens/ClueScene.module.css`,
  `src/screens/photo-geometry.ts`, seu teste,
  `src/collectibles/catalog.ts` e este guia.
- Fluxo: `App` acrescenta um contador de ocorrência aos cues de interação; os
  identificadores idempotentes da finalização continuam estáveis. `ClueScene`
  observa o quadro, calcula o plano de `object-fit: cover` a partir das
  dimensões originais e posiciona o botão do Fetimon nesse plano.
  `FetimonOverlay` compartilha a regra de visibilidade entre Quiz e
  visualizador: a persistência ocorre no clique, enquanto somente a saída
  visual e a devolução de foco aguardam até 160 ms.
- Validação: reprodução vermelha e correção verde da revanche, teste unitário
  da geometria, revisão visual em 1280 × 800 e 360 × 740 e `qa:local` completo:
  65 testes Vitest e 189 E2E passaram; 28 E2E foram pulados
  intencionalmente pela matriz.
- Riscos ou limites: a dificuldade visual ainda é subjetiva; aparelhos reais
  podem motivar pequenos ajustes de âncora, mas o recorte responsivo não deve
  mais deslocar o mascote da fotografia.

### 2026-07-26 — Revisão responsiva mobile-first

- Comportamento: Home e Coleção usam faixas horizontais nativas; o Quiz mobile
  prioriza a fotografia e rola pelo documento com cronômetro sticky; percurso e
  ranking começam recolhidos somente no Resultado de telefone; telas baixas
  podem rolar sem esconder descrições.
- Arquivos: shell em `src/app/App.module.css`; telas e CSS Modules de Home,
  Modos, Instruções, Quiz, ImageViewer, Resultado, Coleção e Créditos; testes de
  tela, `foundation.spec.ts` e `mobile-experience.spec.ts`.
- Fluxo: nenhuma ação pública ou evento do jogo mudou. O Quiz apenas observa o
  feedback renderizado depois dos 160 ms existentes e, se necessário, o traz
  para a viewport sem mover foco. Os painéis do Resultado mantêm estado React
  temporário e são forçados abertos pelo CSS desktop.
- Validação: conteúdo, áudio, build, lint, Vitest, E2E, `qa:local`, revisão
  visual nos breakpoints definidos e verificação do diff.
- Riscos ou limites: faixas horizontais dependem de gesto ou teclado e exigem
  teste final em aparelhos reais; a composição desktop foi preservada por
  media queries, mas continua coberta também por regressão visual automatizada.

### 2026-07-26 — Correção de sobreposições no mobile

- Comportamento: o marcador numérico dos modos permanece dentro da faixa da
  Home; “Ver coleção” e “Seu percurso” ocupam blocos separados no Resultado; e
  número, nome e texto auxiliar dos carimbos não se sobrepõem na Coleção.
- Arquivos: `Home.module.css`, `Result.module.css`, `Collection.module.css`,
  `mobile-experience.spec.ts` e este guia.
- Fluxo: apenas a geometria abaixo de `42rem` mudou. Regras, estado, callbacks,
  conteúdo e composição desktop permanecem iguais.
- Validação: revisão no navegador em 360 × 740, contratos geométricos E2E,
  conteúdo, áudio, build, lint e 66 testes Vitest passaram.

### 2026-07-26 — Caderno da Cidade e compartilhamento de resultado

- Comportamento: cada carimbo descoberto abre um Caderno editorial temporário
  com curiosidade, duas fotografias, créditos e ampliação; o Resultado oferece
  Web Share, cópia e seleção manual de um placar sem spoilers.
- Arquivos: modelo em `src/content/city-notebook.ts`; componentes
  `CityNotebook`, `Collection` e `ImageViewer`; helper `result-share.ts`;
  integração e CSS de `Result`; testes Vitest, Playwright e Axe associados.
- Fluxo: a Coleção passa o manifesto completo, resolve somente a cidade
  escolhida e restaura o foco ao fechar. O Resultado gera a URL pública da Home
  e tenta compartilhar, copiar ou expor o mesmo texto em campo somente leitura;
  cancelamento nativo não aciona fallback.
- Validação: contratos puros, integração React, foco em diálogos aninhados,
  acessibilidade, overflow, texto a 200%, alvos de 44 px e altura mobile foram
  adicionados às suítes. O `qa:local` final passou com 88 testes Vitest e
  200 testes E2E aprovados; 72 casos E2E foram pulados intencionalmente pela
  matriz de projetos.
- Riscos ou limites: Web Share e clipboard dependem das permissões e suporte do
  navegador; por isso o último nível continua disponível para seleção manual.

### 2026-07-26 — Protótipo musical reproduzível com Lutier

- Comportamento: nenhuma mudança no jogo; `Rota Aberta` é uma faixa de avaliação
  com 39,5 segundos, criada como música de fundo leve antes de qualquer
  reintrodução de trilha no runtime.
- Arquivos: fontes `.synth` e `.score`, WAV mestre, MP3 de audição e instruções
  em `research/lutier-prototype/`; avaliação técnica e de licença em
  `research/lutier-evaluation.md`.
- Fluxo: o Lutier no commit fixado recebe instrumentos/mix e partitura em texto,
  renderiza deterministicamente com seed `42` e entrega somente arquivos de
  pesquisa. Nada foi acrescentado a `public/audio/`, `audio-sync`, manifesto ou
  adapter React.
- Validação: 31 testes DSP e quatro testes golden do Lutier passaram; o render
  final é PCM estéreo 44,1 kHz/16 bits, -21,5 LUFS e -1,5 dBTP. Fontes
  versionadas foram rerenderizadas e comparadas byte a byte com o mestre.
- Riscos ou limites: a faixa ainda depende de avaliação por escuta, não possui
  fechamento de loop, preserva alguma sobreposição entre piano e kalimba e não
  deve ser integrada antes de uma decisão musical e da clarificação da licença.

### 2026-07-28 — Configuração das engineering skills

- Comportamento: nenhuma regra ou interface do jogo mudou; as engineering
  skills passam a usar GitHub Issues e documentação de domínio single-context.
- Arquivos: `AGENTS.md`, `docs/agents/issue-tracker.md`,
  `docs/agents/domain.md` e este guia.
- Fluxo: as skills consultam `docs/agents/` para localizar tickets, `CONTEXT.md`
  e ADRs; esses documentos de domínio serão criados somente quando houver
  conteúdo real.
- Validação: estrutura, referências internas, whitespace e diff conferidos.
- Riscos ou limites: a skill de triagem não está instalada, portanto nenhum
  vocabulário de labels foi configurado.

### 2026-07-28 — Roteamento autônomo das engineering skills

- Comportamento: nenhuma regra ou interface do jogo mudou; Lucas pode pedir
  diretamente o resultado sem escolher uma skill ou decorar o fluxo.
- Arquivos: `AGENTS.md` e este guia.
- Fluxo: o agente seleciona o menor workflow seguro para a tarefa e informa
  quando ele acrescentar entrevista, protótipo, Issues, commit, publicação ou
  uma fronteira de revisão; um `$skill` explícito continua prevalecendo sobre o
  roteamento automático.
- Validação: referências, redação, whitespace e diff conferidos.
- Riscos ou limites: ações externas ou que ampliem materialmente o escopo
  continuam dependendo de autorização; roteamento autônomo não concede novas
  permissões.

### 2026-08-01 — Expansão editorial para 30 cidades

- Comportamento: doze municípios do Sul de Minas foram acrescentados ao catálogo,
  mantendo seis rodadas sorteadas, duas fotografias no Clássico, duas dicas
  progressivas, curiosidade, créditos completos e as regras de pontuação. O
  Passaporte e a Coleção passaram a render automaticamente 30 posições; a tela
  de Créditos passou a calcular também o texto do resumo de registros.
- Arquivos: fontes em `source/files/classic_rounds.json`,
  `source/assets/city_images/sources.json` e `source/images/`; pipeline e schema
  em `scripts/content-pipeline.ts`, `scripts/content-check.mjs` e
  `src/content/schema.ts`; derivados em `src/content/generated/` e
  `public/content/images/`; pesquisa em
  `research/minasguess-city-expansion-30.md`; testes E2E e Vitest atualizados.
- Fluxo: a fonte editorial exige exatamente duas dicas, quatro alternativas
  únicas e índice alinhado à cidade correta. Cada par de PNGs é vinculado pelo
  `spriteFile`, regenerado em AVIF/WebP/JPEG e publicado com a atribuição
  correspondente, sem editar os diretórios derivados manualmente.
- Validação: `content:check` confirmou
  `cities=30 activeImages=60 sourceCities=30 curiosity=30`, além de 60 ativos,
  360 variantes e 60 fallbacks no pipeline. `audio:check`, build, lint e os 88
  testes Vitest passaram; o gate completo passou com 202 testes E2E e 80 casos
  pulados intencionalmente pela matriz de projetos. A matriz de conteúdo usa
  oito seeds e visitou todas as 30 cidades em desktop-low e mobile. A revisão
  visual conferiu os novos PNGs e os fluxos de fotos, dicas, curiosidade,
  créditos e Caderno em 1280 × 800 e 360 × 740.
- Riscos ou limites: a expansão amplia o tempo de revisão manual de imagens e
  créditos em 1280 × 800 e 360 × 740; não altera pontuação, duração, áudio,
  visual congelado nem armazenamento local.

### 2026-08-01 — Auditoria de qualidade e direitos das 60 imagens

- Comportamento: o catálogo mantém 60 imagens e dois registros por cidade. A
  auditoria visual manual conferiu PNGs reais de 1290×1006, 8-bit sRGB, sem
  mosaico, marca d’água, data, interface ou ampliação artificial. Santa Rita do
  Sapucaí recebeu uma vista diurna licenciada; Varginha recebeu uma foto limpa
  da nave iluminada. Os dois assetIds e suas posições foram preservados.
- Arquivos: `source/images/`, `source/assets/city_images/sources.json`,
  `scripts/content-pipeline.ts`, `src/content/content.test.ts`, derivados em
  `src/content/generated/` e `public/content/images/`, além de
  `research/minasguess-image-quality-rights-audit.md`.
- Direitos: o pipeline exige autor, origem, licença, termos, URL de licença,
  tratamento e risco baixo; confere o arquivo real e bloqueia Flickr sem
  licença aberta compatível ou autorização registrada, inclusive “All rights
  reserved”. Nenhum registro direto Flickr da conta Santa Rita foi publicado;
  cinco créditos upstream Flickr com CC BY 2.0 continuam ancorados em páginas
  Wikimedia Commons verificadas.
- Fluxo: os PNGs em `source/` continuam sendo a fonte editável. O conteúdo e
  os derivados foram regenerados exclusivamente por `content:generate`; a
  tela de Créditos continua exibindo contagem dinâmica, origem, licença e
  links individuais.
- Validação: `content:check` passou com 60 fontes, 60 ativos, 60 registros de
  direitos, 360 variantes e 60 fallbacks; a bateria completa de áudio, build,
  lint, Vitest, E2E e revisão manual deve ser registrada após a execução final.
- Riscos ou limites: licenças abertas não dispensam atribuição. Candidatos
  Flickr públicos, mas marcados “All rights reserved”, permanecem bloqueados;
  a auditoria não presume autorização nem faz hotlink.

### 2026-08-01 — Correção pós-revisão das imagens

- Comportamento: `carmo-de-minas-2` foi recortada diretamente do original
  Commons de 3296×2472 para remover o carimbo amarelo de data; `ouro-fino-1`
  passou a usar o original de 2848×2134 de Fabricio de Souza Menegildo, e
  `ouro-fino-2` foi regenerada a partir do original de 1841×1080. Extrema,
  Passa Quatro e Maria da Fé também receberam fontes originais maiores, e
  Caxambu, Gonçalves, Baependi e Andradas foram reexportadas dos originais,
  sem ampliação artificial. IDs, ordem, alternativas e regras do jogo
  permanecem inalterados; a dica decisiva de Maria da Fé foi alinhada ao novo
  par de fotos.
- Direitos: as imagens novas apontam para páginas Wikimedia Commons com CC BY,
  CC BY-SA ou domínio público, com autor, origem, licença e termos completos.
  A fonte de `ouro-fino-1` é [Menino da Porteira.JPG](https://commons.wikimedia.org/wiki/File:Menino_da_Porteira.JPG);
  a pesquisa e os recortes estão detalhados no relatório de auditoria.
- Arquivos: `source/images/`, `source/assets/city_images/sources.json`,
  `source/files/classic_rounds.json`, `src/content/content.test.ts`,
  `research/minasguess-image-quality-rights-audit.md` e os diretórios derivados
  regenerados pelo pipeline.
- Validação: `content:check` confirmou `cities=30 activeImages=60
  sourceCities=30 curiosity=30`, 360 variantes, 60 fallbacks e 60 direitos;
  `audio:check`, build, lint e 88 testes Vitest passaram. A matriz E2E
  percorreu todas as cidades; a execução final passou com 202 testes E2E e 80
  casos pulados. Uma tentativa intermediária teve uma flutuação concorrente no
  teste da marca, que também passou isoladamente. A auditoria visual dos novos PNGs foi feita em contato de 1290×1006, incluindo Carmo,
  Ouro Fino, Extrema, Passa Quatro e Maria da Fé.

### 2026-08-02 — Segunda revisão independente da expansão e das imagens

- Comportamento: a revisão manteve 30 cidades, 60 imagens, IDs, ordem, regras,
  pontuação, duração e armazenamento. `campanha-1` passou a usar um detalhe
  frontal limpo da Catedral de Santo Antônio, sem o painel do carro da imagem
  anterior; `tres-coracoes-1` passou a mostrar a Praça do Pelé com cabeça e
  troféu inteiros no enquadramento.
- Direitos: as duas substituições usam originais Wikimedia Commons de
  Sintegrity e Diegobiavati sob CC BY-SA 4.0. Os três registros em domínio
  público agora também possuem URL explícita para os termos `PD-self`; nenhum
  ativo direto do Flickr ou marcado “All rights reserved” foi introduzido.
- Pipeline: além dos PNGs de origem, cada AVIF, WebP e JPEG gerado é agora
  decodificado e validado por formato, dimensões, 8-bit sRGB e três canais. A
  matriz das 30 cidades fixa os viewports em 1280×800 e 360×740.
- Arquivos: `source/images/`, `source/assets/city_images/sources.json`,
  `scripts/content-pipeline.ts`, `src/content/content.test.ts`,
  `tests/e2e/all-cities-content.spec.ts`, documentação e derivados regenerados
  exclusivamente por `content:generate`.
- Validação: `content:check` confirmou 30 cidades, 60 ativos, 360 variantes,
  60 fallbacks e 60 direitos; `audio:check`, build, lint e 88 testes Vitest
  passaram. O `qa:local` completo passou com 202 testes E2E e 80 skips de
  matriz intencionais; as duas execuções de conteúdo visitaram as 30 cidades
  em 1280×800 e 360×740. A auditoria cruzada confirmou 60 hashes únicos, 60
  linhas no relatório e nenhum erro de metadados, direitos, derivados ou
  marcadores de origem.

### 2026-08-02 — Gate B: novo par fotográfico de Santa Rita do Sapucaí

- Comportamento: as duas pistas de Santa Rita passam a ser a fachada do Inatel
  e a microeletrônica no laboratório (Wesley Sousa / ASCOM-SEAPC-MCTI, CC BY
  2.0). IDs, ordem, regras, dicas de tecnologia e curiosidade do Inatel
  permanecem. A cidade segue no catálogo, Coleção, Créditos e no sorteio das
  partidas (sem denylist).
- Arquivos: `source/images/img_santa_rita-animation 1-000.png` e
  `1-001.png`; registros em `source/assets/city_images/sources.json`; nota em
  `source/files/classic_rounds.json`; derivados regenerados por
  `content:generate`; relatório
  `research/santa-rita-photo-gate-b-2026-08-02.md` e
  `research/minasguess-image-quality-rights-audit.md`.
- Fluxo: fontes editoriais → `content:generate` → manifesto, atribuições e
  variantes em `public/content/images/`. Nenhum PNG derivado foi editado à
  mão.
- Validação: `content:check` com 30 cidades, 60 ativos, 360 variantes e 60
  direitos; `audio:check`, build, lint e 88 testes Vitest passaram; `qa:local`
  com 202 E2E e 80 skips de matriz.
- Riscos ou limites: a segunda pista é temática (eletrônica), não geográfica
  isolada; o letreiro do Inatel ficou como reserva documentada e não entrou no
  par ativo.

### 2026-08-02 — Nome da cidade nos carimbos descobertos

- Comportamento: no Passaporte da Coleção, cartões descobertos mostram o nome
  da cidade em destaque (fundo mata, texto creme), com “Carimbo conquistado”
  como apoio. O número da posição e o selo MG passam a ser secundários.
  Cartões bloqueados seguem sem spoiler (“Cidade não descoberta”).
- Arquivos: `src/screens/Collection.tsx`, `src/screens/Collection.module.css`,
  `src/screens/Collection.test.tsx`, `tests/e2e/mobile-experience.spec.ts` e
  este guia.
- Fluxo: a persistência e o Caderno não mudaram. Apenas a hierarquia visual e a
  grade dos botões de carimbo foram refeitas com classes explícitas, para o
  nome ocupar a largura inteira do cartão em desktop e mobile.
- Validação: lint, typecheck, 5 testes Vitest da Collection e os E2E de
  Coleção/`mobile-experience` em `desktop-low` e `mobile` passaram.
- Riscos ou limites: nomes longos usam até três linhas com clamp; a altura
  compacta da faixa mobile foi calibrada para manter a página curta. Os estilos
  de descoberto usam `.stampGrid li.stampFound > button` para vencer o fundo
  creme base; seletor mais fraco deixa o nome creme invisível no cartão.

### 2026-08-02 — Volume dos efeitos e confetti de vitória

- Comportamento: todos os cues do `browser-adapter` saem em volume `0.42`.
  Na vitória, o confetti fica mais denso, com peças um pouco maiores e queda
  mais lenta (~3–4 s, opacidade alta por mais tempo).
- Arquivos: `src/audio/browser-adapter.ts`, teste do adapter,
  `src/screens/Result.tsx`, `Result.module.css` e este guia.
- Fluxo: áudio e visual de resultado continuam independentes da pontuação;
  `prefers-reduced-motion` ainda remove o confetti.
- Validação: testes do adapter e do Result devem permanecer verdes; escuta e
  olhada no navegador confirmam o equilíbrio final.
- Riscos ou limites: volume único para todos os cues; aplauso e trombone ainda
  podem parecer mais presentes que cliques curtos por causa da gravação.

### 2026-08-02 — Trombone de derrota final com fade longo

- Comportamento: `mg_audio_derrota_final.mp3` usa a duração completa (~5,2 s)
  da fonte CC0, com fade-out exponencial a partir de ~1,7 s (estilo final de
  música), em vez de um corte seco em 2,35 s.
- Arquivos: `scripts/audio-sync.mjs`, `public/audio/mg_audio_derrota_final.mp3`,
  `assets/audio-sources/README.md` e este guia.
- Fluxo: `audio:sync` aplica `afade` sem `atrim`; `finalDefeat` mantém o mesmo
  nome de arquivo.
- Validação: `audio:sync` e `audio:check` com duração ≈ fonte.
- Riscos ou limites: o efeito volta a ser mais longo; se ainda parecer longo
  demais, adiantar o início do fade em `audio-sync.mjs` e regenerar.

### 2026-08-02 — Selos individuais no Passaporte

- Comportamento: cada cidade descoberta recebe um selo com iniciais próprias
  (ex.: Santa Rita → `SR`, Itajubá → `IT`), na mesma cor latão, rotação e
  borda. Bloqueadas seguem com `MG` neutro, sem spoiler. Variações de tom,
  rotação e borda por cidade foram retiradas para não sugerir ranking visual.
- Arquivos: `src/screens/passport-seal.ts`, testes, `Collection.tsx`,
  `Collection.module.css` e este guia.
- Fluxo: `passportSealLabel` / `citySealInitials` só definem as letras.
- Validação: testes de iniciais e Collection devem permanecer verdes.
- Riscos ou limites: colisão de siglas entre cidades diferentes é aceitável;
  o nome completo no cartão desambigua.

### 2026-08-02 — Alma de curto prazo: títulos, feedback e conquistas

- Comportamento: a tela de Resultado mostra um título de desempenho (ex.:
  Turista Perdido, Conhecedor das Praças, Queijim Supremo) derivado só de
  `GameResult`; partida perfeita (hits = total, concluída) usa “Rota perfeita.”
  e `data-result-perfect`. O share inclui a linha `Título: …` sem nomes de
  cidade. O Quiz escolhe títulos de feedback em variantes mineiras de forma
  estável por rodada. Cinco conquistas cosméticas (`first-trip`,
  `challenge-once`, `three-hits`, `five-matches`, `perfect-run`) ficam em
  `localStorage`, desbloqueiam em `finishMatch` e aparecem na Coleção com
  avisos globais.
- Arquivos: `result-title.ts`, `quiz-feedback-copy.ts`,
  `src/persistence/achievements.ts`, `finish-match.ts`, `App.tsx`,
  `Collection.tsx`, testes e este guia.
- Fluxo: funções puras calculam título/copy/critérios; React só renderiza;
  conquistas usam `processedResultIds` como o Passaporte.
- Validação: unitários de título, share, feedback, achievements, finish-match,
  Collection e App; typecheck e lint.
- Riscos ou limites: conquistas não alteram pontuação; “acerto sem dica” ficou
  de fora porque o `GameResult` ainda não expõe uso de dica.

### 2026-08-02 — Resultado enxuto, conquistas estilo carimbo e toast confiável

- Comportamento: o Resultado remove o kicker “modo · resultado final” e a
  linha de status “0/6 cidades”; título de desempenho, h1 e intro permanecem.
  Conquistas na Coleção usam o mesmo padrão visual de carimbo (fundo mata,
  selo, nome, meta). Avisos de coleção/conquista não pausam no hover, fecham
  pelo × e somem ao sair do Resultado (home, replay, modos, coleção, etc.).
- Arquivos: `Result.tsx`, `Collection.tsx`/`Collection.module.css`,
  `CollectionNotice.tsx`, `App.tsx`, testes e E2E classic/challenge.
- Validação: unitários de Result, Collection e CollectionNotice; typecheck e
  lint.

### 2026-08-02 — Frases raras e contador de segredos

- Comportamento: no feedback do Quiz, além da curiosidade, ~22% das rodadas
  revelam uma “Fala da estrada” estável por cidade. Oito segredos cosméticos
  (falas raras 1/5/10, passaporte 10/30, três Fetimons, clássico+desafio,
  arquivo da rota perfeita) ficam em `localStorage` e na Coleção sem spoiler
  quando bloqueados. Toasts de conquista/segredo no fim da partida são
  agregados (1 item ou “N desbloqueadas”); o segredo perfect não gera toast se
  a conquista Queijim Supremo já avisou o 6/6. Abrir a Coleção faz sync
  silencioso de passaporte/Fetimons para quem já tinha progresso antigo.
- Arquivos: `city-rare-lines.ts`, `quiz-rare-line.ts`, `secrets.ts`, `Quiz.tsx`,
  `App.tsx`, `Collection.tsx`, notices e testes.
- Fluxo: `pickRareLineReveal` decide a fala; `recordRareLine` e `applyMatch` /
  `syncCollections` atualizam segredos no `App` sem alterar pontuação.
- Validação: testes de linhas, reveal, secrets, notices, Collection e App;
  typecheck e lint.
- Riscos ou limites: chance ~22% pode exigir várias partidas para ver a fala;
  copy das 30 linhas é editorial e pode ser refinada sem pipeline.

### 2026-08-02 — Correções da auditoria beta

- Comportamento: o timer do Desafio não drena 2× no feedback (uma fonte de
  tick em `active-round` + feedback, hoje implementada pelo scheduler único de
  `use-round-runtime.ts`); rotas de review `?screen=quiz|result` não gravam ranking/
  coleções/FETIN/falas até o jogador sair do preview; Result em prévia não
  mostra “Registrando…” eterno; timeout não conta como “completou”
  Desafio/`both-modes`; cap de `processedResultIds`; sync de segredos no
  deep-link da Coleção; Error Boundary; toasts mais curtos; safe-area nos
  headers sticky; dica FETIN nas Instruções do Clássico; Escape/foco no sheet
  de dica; contraste de cards bloqueados; status de share some após 3s.
- Arquivos: `App.tsx`, `AppErrorBoundary.tsx`, `main.tsx`, persistence
  (achievements/secrets/travel/storage), Quiz/Result/Instructions/CSS,
  testes e este guia.
- Validação: unitários (incl. double-tick, review storage, timeout semantics);
  typecheck e lint; review OpenCode no diff (3 fixes pós-review).
- Riscos ou limites: multi-aba e e2e no build de produção ficaram de fora.

### 2026-08-02 — Responsividade mobile (review OpenCode)

- Comportamento: no Quiz ≤42rem o timer ocupa a largura total (Desafio
  legível); ImageViewer em flex para o crédito não ser cortado com safe-area;
  Coleção mais compacta nas rails; e2e mobile aceita prévia de ranking e
  altura da Coleção com seções novas; Home com padding um pouco menor no
  mobile (folga no contrato de altura); Modes/Instructions e shell passam a
  rolar abaixo de 45rem de altura (antes 40rem), evitando botões cortados.
- Arquivos: `Quiz.module.css`, `ImageViewer.module.css`,
  `Collection.module.css`, `Home.module.css`, `ModeSelection.module.css`,
  `Instructions.module.css`, `App.module.css`, `mobile-experience.spec.ts`.
- Validação: `mobile-experience` (project mobile) 4/4; unit/lint.
- Riscos ou limites: playtest em iPhone real (notch) ainda recomendado.

### 2026-08-04 — Remoção da tela de Instruções

- Comportamento: a fase `instructions` e a tela “Olhe com calma.” /
  “Confie no primeiro olhar.” saíram do funil. Escolher Clássico ou Desafio
  (Home ou ModeSelection) **inicia a partida** na hora. Deep-link legado
  `?screen=instructions&mode=…` redireciona para o quiz desse modo.
  Evento de core: `start` carrega `mode` e vale a partir de `menu` ou
  `mode-selection` (sem `select-mode`).
- Arquivos: `game-core` (types/reducer/api), `session.ts`, `App.tsx`,
  removidos `Instructions.tsx`/CSS, testes unitários e e2e, este guia.
- Validação: lint + unit tests.
- Riscos ou limites: regras do modo só na Home/ModeSelection e no próprio
  Quiz; playtest do funil curto recomendado.

### 2026-08-04 — Home despoluída (modos leves)

- Comportamento: cards de modo na Home com título curto, 1 linha, 3 fatos e
  CTA. “Como funciona” permanece o loop comum.
- Arquivos: `Home.tsx`/`Home.module.css`, `mode-copy.ts`, testes, este guia.

### 2026-08-04 — Contato e Saiba mais sobre a cidade

- Comportamento: **Entre em contato** no rodapé da Home e na tela de Créditos
  abre `mailto:fariadev147@hotmail.com` (assunto padrão “MinasGuess — contato”).
  **Saiba mais** só após a cidade ser revelada: perto do crédito da foto no
  Quiz, no feedback da rodada e no detalhe do percurso no Resultado. O link
  leva à busca da Wikipédia em português por “{cidade} Minas Gerais” (helper
  puro, sem conteúdo por cidade no manifesto).
- Arquivos: `src/util/external-links.ts` (+ teste), `Home.tsx`/`Home.module.css`,
  `Credits.tsx`/`Credits.module.css`, `Quiz.tsx`/`Quiz.module.css`,
  `Result.tsx`/`Result.module.css`, testes Credits/Result, este guia.
- Validação: vitest external-links, Credits, Result (+ App se aplicável).
- Riscos ou limites: busca Wikipedia pode ambiguidade em nomes comuns; v2 pode
  fixar `learnMoreUrl` editorial por cidade se precisar.

### 2026-08-04 — Polish visual: Home, dica, reveal, Result e notices

- Comportamento: correção de qualidade pós-playtest. Home ganhou padding de
  seção e respiro entre “Como funciona”, modos e “Pronto para jogar”. O botão
  **Usar dica** deixa de ter sombra/borda clipadas (`overflow` do hint row).
  O reveal do Resultado virou tela própria com scrim **papel opaco** (sem
  verde do score por baixo), cartão centrado e board **desmontado** até
  avançar/pular; scroll volta ao topo no board. No Result, “Ver coleção” não
  sobrepõe o progresso do carimbo (`height: 100%` removido) e as ações têm
  gap real em relação ao resumo. Toast de coleção alinhado ao visual do jogo
  (papel, borda, sombra offset, Londrina).
- Arquivos: `Home.module.css`, `Quiz.module.css`, `ResultReveal.tsx` + CSS,
  `Result.tsx` + CSS, `CollectionNotice.module.css`, este guia.
- Validação: vitest Result/reveal/CollectionNotice/App; tsc; lint.
- Riscos ou limites: playtest visual em mobile real ainda recomendado para
  validar ritmo da Home e do reveal.

### 2026-08-04 — Pós-beta: créditos, Home enxuta, copy e bugs de coleção

- Comportamento: Maria Clara passa a constar como Idealizadora nos Créditos
  (lista da equipe). Na Home, “Como joga” virou “Como jogar” (âncora da
  mecânica); saíram a demonstração interativa e o banco/amostra de cidades;
  títulos da Home e da seleção de modo ficaram mais diretos; feedback de
  rodada perdeu metáforas forçadas. Fetimon não encontrado na Coleção não
  carrega mais o PNG real (placeholder “?”), então arrastar a arte não
  revela o personagem. Toast de conquista/coleção auto-fecha, mantém o ×
  clicável no fade e força dismiss no segundo clique / failsafe.
- Arquivos: `Credits.tsx`, `Home.tsx`, `App.tsx`, `ModeSelection.tsx`,
  `quiz-feedback-copy.ts`, `Collection.tsx`/`Collection.module.css`,
  `CollectionNotice.tsx`, testes unitários e e2e de Home/modos.
- Validação: vitest (Credits, Collection, CollectionNotice, App, feedback);
  typecheck e lint.
- Riscos ou limites: e2e completo e playtest visual da Home enxuta ainda
  recomendados antes de publicar.

### 2026-08-04 — Resultado: sequência de reveal em cartões

- Comportamento: após uma partida real (não em `previewMode`/`?screen=result`),
  o Resultado abre em fase **reveal**: cartões em overlay (desempenho →
  pontuação → acertos → passaporte → FETIN/conquistas/segredos se houver).
  **Avançar** / Enter; **Pular** / Escape abre o **board** completo atual.
  Confete só no board; toasts de finish de carimbo/conquistas/segredos foram
  suprimidos (o reveal + linhas do board cobrem). `prefers-reduced-motion`
  colapsa a 1 cartão. Failsafe 450ms se finish demorar.
- Arquivos: `result-reveal.ts`, `ResultReveal.tsx` + CSS, `Result.tsx`,
  `App.tsx` (sem notices de finish), testes unitários e e2e
  (`tests/e2e/result-reveal.ts` helper `dismissResultReveal`).
- Validação: vitest Result/reveal/App; e2e classic/challenge com skip.
- Riscos ou limites: e2e deve pular o reveal antes de assertar o board.

### 2026-08-04 — Resultado: FETIN, conquistas e segredos da partida

- Comportamento: o resumo do Resultado lista só linhas **com achado**
  (zeros escondidos; bloco some se nada novo). **FETIN** usa mini-ícones
  dos mascotes; **Conquistas** e **Segredos** usam selos redondos no
  idioma da Coleção (`OK` desbloqueado; pendente `MG` / `??`). Títulos e
  contagens da partida. Segredos no meio + `applyMatch`; conquistas via
  `finishMatch`. Zera em start/replay/home.
- Arquivos: `App.tsx`, `Result.tsx`, `Result.module.css`, `Result.test.tsx`,
  este guia.
- Validação: vitest Result (+ App se aplicável).
- Riscos ou limites: enquanto `finishMatch` não fecha, linhas de
  conquistas/segredos podem mostrar “Registrando…”; prévia não grava.

### 2026-08-04 — Home: subtítulo ecoa a pergunta do hero

- Comportamento: o subtítulo do hero deixa de listar a mecânica
  (“compare pistas… quatro cidades…”) e responde à pergunta
  “Reconhece Minas só de olhar?” — “Fotos reais do Sul de Minas —
  seis rodadas para ver se o olhar basta.” Como jogar / modos seguem
  com o detalhe operacional.
- Arquivos: `src/screens/Home.tsx`, este guia.
- Validação: copy-only; smoke visual da Home.
- Riscos ou limites: nenhum.

### 2026-08-04 — Fetimon: spawn aleatório, reaparece e dica grátis

- Comportamento: no Clássico, cada pista tem ~22% de chance de esconder um
  Fetimon (id + posição aleatórios, seed estável `cidade:rodada:imageId`).
  Reaparece após coletar (some só após o toque naquela imagem da partida).
  Em ~55% dos toques elegíveis, libera a próxima dica da cidade **sem −25**
  (máx. 1×/rodada; elegibilidade em `canApplyFetimonFreeHint` no game-core).
  Senão, “passou por aqui” (reencontro) ou só coleção (1ª vez). Desafio sem
  Fetimon.
- Arquivos: `game-core` (`fetimon-free-hint`, `canApplyFetimonFreeHint`),
  `collectibles/fetimon-spawn.ts` + `fetimon-reward.ts`, `util/stable-bucket`,
  `App`/`Quiz`/`FetimonOverlay`/`ClueScene`/`ImageViewer`, Instructions/
  Collection, e2e collection.
- Validação: vitest game-core, reward, spawn, App; typecheck/lint.
- Riscos ou limites: posição aleatória pode ser pouco camuflada; taxas
  `FETIMON_SPAWN_CHANCE_PERCENT` e `FETIMON_FREE_HINT_CHANCE_PERCENT`
  sintonizáveis.

### 2026-08-04 — Mascote decorativo na Home

- Comportamento: o mascote pão-de-queijo (4 poses positivas) aparece de forma
  enxuta na Home — hero (festa, ao lado do Jogar), um por passo em Como
  funciona (bússola / café / confiante / festa) e CTA final (festa). Cards de
  modo sem personagem. Pose de pânico fora deste escopo. Assets em
  `public/brand/mascote/` (WebP + PNG), helper `src/brand/Mascot.tsx`.
- Arquivos: `public/brand/mascote/*`, `public/brand/README.md`,
  `src/brand/mascote.ts`, `src/brand/Mascot.tsx`, `Home.tsx`,
  `Home.module.css`, este guia.
- Validação: lint + vitest; smoke visual da Home.
- Riscos ou limites: recortes gerados por IA — se o glow residual incomodar no
  limestone, reprocessar; mobile encolhe o mascote para não estourar scroll.

### 2026-08-04 — Mascote: composição ao lado (não no botão)

- Comportamento: mascote sai de ao lado do “Jogar agora”. No hero fica
  grande, apoiado no canto da fotografia da pista. No CTA final, layout em
  duas colunas (personagem | texto + botão) em escala bem maior. Como
  funciona mantém um mascote por passo, um pouco maior. Correção de CSS:
  regras de `picture/img` do clueViewer não atingem mais o mascote.
- Arquivos: `Home.tsx`, `Home.module.css`, este guia.
- Validação: lint + App.test; smoke visual desktop/mobile.
- Riscos ou limites: mascote no canto pode roubar um pouco da legenda da
  pista; ajustar left/bottom se a foto mudar de proporção.

### 2026-08-04 — Mascote confiante: cor revisada

- Comportamento: pose `confiante` (paradinho / Escolha) trocada pela arte
  com cor e textura alinhadas ao restante do set.
- Arquivos: `public/brand/mascote/confiante.{webp,png}`, `src/brand/mascote.ts`.
- Validação: asset servido no dev; smoke visual Como funciona.
- Riscos ou limites: nenhum.

### 2026-08-04 — Mascote fora do hero

- Comportamento: mascote removido da fotografia do hero (competia com a pista).
  Continua em Como funciona (1 por passo) e no CTA final (grande, ao lado).
- Arquivos: `Home.tsx`, `Home.module.css`, este guia.
- Validação: smoke visual.
- Riscos ou limites: nenhum.

### 2026-08-04 — Mascote: set novo (onda + corrida + confiante)

- Comportamento: assets alinhados à pasta `sem fundo` revisada. Pose `cafe`
  removida; entram `onda` (aceno) e `festa` correndo com punho; `confiante`
  atualizado. Mapa: Observe=bussola, Compare=onda, Escolha=confiante,
  Descubra/CTA=festa. Hero sem mascote.
- Arquivos: `public/brand/mascote/*`, `mascote.ts`, `Home.tsx`, brand README,
  este guia.
- Validação: lint; smoke visual.
- Riscos ou limites: hard refresh se o browser cachear WebP antigos.

### 2026-08-04 — Mascote no Resultado por desempenho

- Comportamento: no placar do Resultado, o mascote reage à partida — `festa`
  se bem (≥ metade dos acertos), `confiante` se médio (1+ acertos abaixo da
  metade), `triste` se mal (0 acertos ou timeout). Função `selectResultMascot`.
- Arquivos: `public/brand/mascote/triste.*`, `mascote.ts`, `result-mascot.ts`,
  `Result.tsx`, `Result.module.css`, testes, este guia.
- Validação: vitest result-mascot + Result; lint.
- Riscos ou limites: mascote só no board (após o reveal), não nos cartões da
  sequência inicial.

### 2026-08-04 — Mascote: sync total com pasta (8 poses, sem reuso)

- Comportamento: `public/brand/mascote` regenerado só a partir de
  `Downloads/mascote/sem fundo` (8 PNGs). Pose `confiante` removida. Home e
  Resultado usam poses distintas — Home: bussola/cafe/mapa/festa + CTA onda;
  Resultado: corrida/foco/triste.
- Arquivos: `public/brand/mascote/*`, `mascote.ts`, `Home.tsx`,
  `result-mascot.ts`, testes, brand README, este guia.
- Validação: lint + vitest result-mascot/Result.
- Riscos ou limites: hard refresh se cache de WebP antigo.

### 2026-08-04 — Mascote: removido mapa (Escolha)

- Comportamento: arte joinha+mapa saiu da pasta fonte. Pose `mapa` removida.
  Escolha usa `foco`; Resultado médio usa `cafe` (único reuso, 7 artes / 8 slots).
- Arquivos: `public/brand/mascote/*`, `mascote.ts`, `Home.tsx`, `result-mascot*`,
  `Result.test.tsx`, brand README, este guia.
- Validação: lint + vitest.

### 2026-08-04 — Resultado: mascote = SFX + layout mais apertado

- Comportamento: mascote do Resultado segue a mesma faixa do áudio final
  (`finish-match` resultCue): ≥ metade → `corrida` / vitória; abaixo ou
  timeout → `triste` / derrota. Café “médio” removido. Header do placar mais
  compacto (menos gap, score menor, align start) para aproximar os botões.
- Arquivos: `result-mascot.ts`, testes, `Result.module.css`, brand README,
  este guia.
- Validação: vitest result-mascot + Result; lint.

### 2026-08-04 — Resultado: mascote ao lado do título

- Comportamento: mascote sai de cima do placar e fica na linha do veredito
  (“Partida concluída.” / “Rota perfeita.”), ao lado do h1. Score sozinho à
  direita no desktop.
- Arquivos: `Result.tsx`, `Result.module.css`, este guia.
- Validação: lint + Result.test.

### 2026-08-04 — Curiosidade com mascote e balão de fala

- Comportamento: no feedback do Quiz a curiosidade vira `CuriositySpeech`
  (mascote + balão + texto editorial). Pose fixa **`canto`** (saindo do canto).
  Sticker da foto no desktop permanece só texto (sem personagem). Sem reescrita
  editorial das 30 cidades.
- Arquivos: `CuriositySpeech.*`, `curiosity-mascot.ts`, `Quiz.*`, este guia.
- Validação: lint + vitest CuriositySpeech + App.

### 2026-08-04 — Curiosidade: fix monstro + pose canto

- Comportamento: o mascote na foto herdou CSS de capa da pista
  (`clue-visual picture` full-bleed) e cobriu a fotografia. Correção: pose
  sempre `canto`; seletores de foto scoped a `clue-scene`.
- Arquivos: `public/brand/mascote/canto.*`, `mascote.ts`, `curiosity-mascot.ts`,
  `CuriositySpeech.*`, `Quiz.*`, `Primitives.module.css`, brand README, este guia.
- Validação: lint + vitest; tsc.

### 2026-08-04 — Reveal: cartões maiores e menos vazios

- Comportamento: popup de reveal mais largo (~34rem); cartão com mais
  padding; passo Desempenho com contagem de acertos no texto (sem mascote
  no reveal); selo do passaporte no reveal um pouco maior.
- Arquivos: `ResultReveal.*`, `result-reveal.ts`, testes, este guia.
- Validação: lint + result-reveal/Result tests.

### 2026-08-04 — Resultado: selo do passaporte = Coleção

- Comportamento: o carimbo do Resultado deixa de ser sempre “MG”. Usa as
  mesmas iniciais que a Coleção (`passportSealLabel` / `citySealInitials`)
  quando há cidade (ex.: Machado → MA). Cor e inclinação alinhadas ao selo
  dourado da grade do passaporte. Reveal de passaporte também.
- Arquivos: `Primitives.tsx`/`TravelStamp`, `Result.tsx`, `Result.module.css`,
  `result-reveal.ts`, `ResultReveal.*`, testes, este guia.
- Validação: lint + Result/result-reveal tests.

### 2026-08-04 — Curiosidade: acima de Ampliar imagem

- Comportamento: balão + mascote `canto` no **interior da foto** (clue-visual),
  canto inferior **direito** (arte saindo da direita), balão à esquerda do
  personagem. “Ampliar imagem” fica à esquerda. Card de feedback só veredito
  + “Saiba mais” (+ fala rara).
- Arquivos: `Quiz.tsx`, `Quiz.module.css`, `canto.*`, `CuriositySpeech.*`, este guia.
- Validação: lint + App/CuriositySpeech tests.
- Riscos ou limites: line-clamp no texto; hard refresh se WebP cacheado.

### 2026-08-04 — Créditos: equipe e ferramentas polidas

- Comportamento: removido “colofão” do eyebrow (só MinasGuess). Maria Clara
  passa a **Idealizadora e apoio no design**. Bloco de ferramentas vira lista
  com papéis: Construct 3 (primeiro protótipo), OpenAI/Codex · SpaceXAI/Grok
  Build (auxílio na programação), FFmpeg (efeitos sonoros); contexto FETIN/
  mascotes mantido. Sem o genérico “edição de imagens”.
- Arquivos: `Credits.tsx`, `Credits.module.css`, `Credits.test.tsx`, este guia.
- Validação: vitest Credits.

### 2026-08-04 — Créditos: segundo passe de polimento

- Comportamento: standfirst menciona FETIN/INATEL. FETIN e mascotes entram
  no mesmo card de ferramentas (topo com fundo suave). OpenAI/Codex e
  SpaceXAI/Grok Build em linhas separadas. Coluna de imagens enxuta (sem
  licenseNote). Contato secundário; Voltar continua principal.
- Arquivos: `Credits.tsx`, `Credits.module.css`, `Credits.test.tsx`, este guia.
- Validação: vitest Credits.

### 2026-08-04 — Home: Coleção só no navbar

- Comportamento: o footer deixa de repetir Coleção (já está no header).
  Footer fica com créditos e contato.
- Arquivos: `Home.tsx`, este guia.
- Validação: leitura; e2e de coleção já usa o botão do navbar.

### 2026-08-04 — Modo Competição (1v1 no mesmo aparelho)

- Comportamento: novo modo **Competição** na grade 2×2 de ModeSelection (card
  03; card 04 “Em breve” desabilitado). Setup: partida única ou melhor de 3,
  regras Clássico/Desafio, avatares (mascote + Fetimons) distintos e nomes
  opcionais. Handoff “passa o celular”; cada jogador joga com **rota
  aleatória própria**. Placar por score → hits → tempo; empate não dá vitória
  no Bo3. Coleção (Fetimon + carimbo) grava; **ranking local não**.
  `game-core` permanece single-player; orquestração em `src/competition/`.
- Arquivos: `src/competition/*`, `CompetitionSetup/Handoff/Summary`,
  `ModeSelection` + `mode-copy`, `finish-match` (`skipRanking`), `App.tsx`,
  testes unitários, este guia.
- Fluxo: ModeSelection → setup → handoff P1 → quiz → leg-summary → handoff P2
  → quiz → match-summary/final (Bo3 repete até 2 vitórias ou 3 partidas).
- Validação: vitest (competition, finish-match, ModeSelection, Setup, suite
  completa 170); lint; build.
- Riscos ou limites: sem e2e dedicado ainda; playtest no celular real; 4º modo
  só placeholder; abandonar disputa limpa estado sem confirmação.

### 2026-08-04 — Home: grade 2×2 com Competição

- Comportamento: a seção de modos na Home deixa de ser “Dois modos” e passa a
  mostrar os quatro slots (Clássico, Desafio, Competição, Em breve), alinhada
  à ModeSelection. Clique em “Montar disputa” abre o setup da competição.
- Arquivos: `Home.tsx`, `Home.module.css`, `App.tsx` (`handleModeSelect`),
  `tests/e2e/home.spec.ts`, este guia.
- Validação: vitest App/ModeSelection; lint; tsc.

### 2026-08-05 — Competição: copy, Queijim e bug da 2ª vez

- Comportamento: copy deixa de falar só “celular” (aparelho / um contra o
  outro). Avatar do mascote chama-se **Queijim**. Correção da tela em branco
  na 2ª perna: `start` do core não aceitava fase `result`, então o handoff
  do P2 entrava em `playing` sem quiz; agora `start` também funciona a partir
  do resultado e o App faz `home` + guarda de fase antes de avançar.
- Arquivos: `game-core/reducer.ts`, `App.tsx` (`startCompetitionTurn`),
  copy Home/ModeSelection/Competition*, `competition/avatars.ts`, testes.
- Validação: vitest game-core + competition + setup; lint.

### 2026-08-05 — Competição: placar final comparativo + logo

- Comportamento: tela final da disputa vira resultado especial com duel
  cards (pontos totais, acertos, melhor partida, tempo) e log por partida.
  Logo MinasGuess maior no header das telas de competição.
- Arquivos: `CompetitionSummary.tsx` + CSS, headers Setup/Handoff, este guia.
- Validação: tsc + lint.

### 2026-08-05 — Modo Personalizado (card 04)

- Comportamento: card “Em breve” vira **Personalizado**. Setup no estilo da
  Competição: solo ou 1v1; preset Clássico/Desafio; knobs de rodadas (3/6/9),
  tempo (15–45s), dicas (0–2), fotos (1–2), relógio total on/off. Em 1v1:
  formato partida única / Bo3 / Bo5 / Bo7 + avatares. Coleção sim; ranking não.
- Core: `MatchRules` no estado da partida (`rulesForMode`, `buildMatchRules`);
  Clássico/Desafio permanecem presets bit-compatíveis. Competição carrega
  `rules` no setup e aceita série Bo5/Bo7.
- Arquivos: `game-core/{types,rules,reducer,api}`, `competition/*`,
  `CustomSetup.tsx`, `mode-copy`, `App.tsx`/`session`, Quiz (caps dica/foto),
  CompetitionSummary (labels de formato/rodadas), testes, e2e home, este guia.
- Validação: lint; vitest 174; typecheck/build.

### 2026-08-05 — Setup: scroll de página + CTA sticky

- Comportamento: Personalizado e Competição deixam de rolar só o miolo das
  opções. A página rola inteira; rodapé sticky com resumo da config e botão
  “Começar” em tinta (não dourado de chip). Texto de ajuda do relógio total.
- Arquivos: `CompetitionSetup.module.css`, `CustomSetup.tsx`,
  `CompetitionSetup.tsx`, este guia.
- Validação: vitest setup; lint.

### 2026-08-05 — Home: timeline vs grade de modos

- Comportamento: “Como funciona” deixa de ser grade 2×2 e vira timeline
  vertical (processo). “Modos” sobe na página e permanece a única grade 2×2
  de decisão. Copy deixa de afirmar “sempre 6 cidades” / “modo em breve”.
- Arquivos: `Home.tsx`, `Home.module.css`, e2e home/mobile, este guia.
- Validação: leitura + e2e contracts atualizados.

### 2026-08-05 — Fix pack auditoria CC (bugs/UX/design)

- Navegação: `open-mode-selection` a partir de `result`; limpeza de
  `resultId` em `startMode`/`openModeSelection`; falha de start de leg de
  competição volta ao menu com handoff estável.
- Core: `isValidMatchRules` exige relógio total = rodadas × duração;
  `recordLeg` rejeita perna P2 órfã; guard de imagem com `Math.abs`;
  `isVictoryResult` único.
- Competição UI: handoff Bo3/5/7 + placar; hits com `cityCount`; shells com
  page scroll (sem nested 100dvh locked).
- Design/a11y: stamp cream no carimbo escuro; z-index hint-sheet/Fetimon;
  fontes mobile 0,75rem; contraste secundário em setup/handoff/notice;
  reveal com `aria-label`; preview selo MG; copy timeout “A cidade era…”.
- Arquivos: game-core, competition, App, Handoff/Summary/CSS, Quiz CSS,
  Result, finish-match, audits docs, este guia.
- Validação: vitest 177; lint.
- Relatórios: `docs/audits/2026-08-05/`.

### 2026-08-05 — Fix pack code review 2 (DeepSeek)

- Competição: `recordLeg` idempotente (double/orphan); App volta a handoff
  se a leg for no-op; CompetitionSetup com Bo5/Bo7; `competitionFormatLabel`
  único; copy de empate em série no final.
- Result: intro dinâmica “N de N” / timeout com `cityOrder.length` (sem
  “Seis de seis”).
- Layout: Home sem `100vw` bleed; shell modes `overflow: clip`; ModeSelection
  media blocks fundidos.
- Testes: competition double/draw Bo3; setup Bo5; Result 3/3; App smoke
  Comp/Custom setups.
- Política de empate: série pode fechar no limite de partidas com
  `champion: 'draw'` (sem sudden-death automático).
- Relatórios: `docs/audits/2026-08-05-review2/`.
- Validação: vitest + lint.

### 2026-08-05 — CI e2e pós-merge main

- E2E: títulos de Result (`Rota perfeita` / board), `dismissResultReveal`
  robusto, Challenge sem tela de instruções, timeout copy, curiosity no
  photo bubble, cross-browser img do clue frame.
- A11y: rails de conquistas/segredos com `tabIndex={0}` (scrollable).
- Layout: Home CTA sem `100vw` (overflow horizontal); Quiz decision card
  trava altura no desktop após resposta.
- Validação: vitest 182; e2e subset challenge/home/foundation desktop+mobile+tablet.

### 2026-08-05 — Resultado: contraste do Passaporte MG

- Comportamento: no board do Resultado o carimbo do Passaporte usa fundo
  transparente; o texto (título, cidade, progresso) estava em cream/papel e
  ficava quase ilegível. Passa a usar hierarquia em tinta/folha (ink + green).
- Arquivos: `Result.module.css`, este guia.
- Validação: lint + build; deploy Workers.

### 2026-08-06 — Higiene do repositório e GitHub

- Comportamento: nenhuma mudança de regras do jogo. Limpeza de material
  descartável: relatórios brutos em `docs/audits/`, previews do gate Santa Rita
  em `artifacts/`, protótipo e avaliação de **trilha** Lutier em `research/`
  (SFX do jogo permanece). `advisor-plans/` local removido sem versionar.
- Documentação: README reescrito com preview Worker, quatro modos (Clássico,
  Desafio, Competição, Personalizado), deploy e arquitetura; templates de
  issue/PR; `RELEASE_CHECKLIST` alinhado ao workers.dev (itens de MIME/SPA/OG
  conferidos no preview); brand README com wordmark estável na navbar.
- GitHub: issues de deploy/hospedagem cobertas pelo preview (#3, #4, #5)
  fechadas com evidência; PR #13 reaplicado no `main` (sem merge da branch
  conflitante); branches `docs/github-hygiene` e `feature/post-beta-brainstorm`
  e worktree pós-beta removidos após o conteúdo já estar no `main`.
- Arquivos: `README.md`, `RELEASE_CHECKLIST.md`, `public/brand/README.md`,
  `.github/ISSUE_TEMPLATE/*`, `.github/pull_request_template.md`, remoções
  listadas acima, este guia.
- Validação: `gh`/curl no workers.dev; sync `main` ↔ `origin/main`.
- Riscos ou limites: playtest humano (#1, #2, #6) e itens P2 de a11y/persistência
  (#8–#12) e e2e de produção (#7) seguem abertos.

### 2026-08-08 — Jornada cinematográfica antes do Resultado

- Comportamento: o popup simplificado de cartões deixou de participar do fluxo.
  Partidas solo Clássico e Desafio mostram o mural `PostMatchJourney`, com
  opção de pular e abertura automática do board completo ao terminar. O board
  completo continua visualmente e funcionalmente igual. Personalizado solo
  abre esse board diretamente; Competição mantém handoff e placares próprios.
- Áudio: `finishMatch` continua escolhendo o cue final, mas não o reproduz.
  `App` o mantém pendente durante a jornada e o libera uma única vez quando
  `ResultExperience` confirma a entrada do board. Personalizado e Competição,
  que não usam a jornada, reproduzem no respectivo resultado existente.
- Arquivos: `App.tsx`, `finish-match.ts`, `ResultExperience.tsx`,
  `PostMatchJourney*`, helpers `post-match-*`, `Result.tsx`, assets em
  `public/result-journey/`, testes unitários/e2e e este guia. O conjunto
  `ResultReveal*`/`result-reveal*` foi removido.
- Validação: `content:check`, `audio:check`, typecheck/build, lint e 199 testes
  Vitest. A matriz E2E usa o helper histórico `dismissResultReveal`, que agora
  pula a jornada quando ela estiver presente.
- Riscos ou limites: o Personalizado aceita 3/6/9 cidades e ainda não recebeu
  a jornada. A composição atual possui seis posições de polaroid e repetiria
  posições acima desse total; a adaptação depende de aprovação antes de ser
  implementada.

### 2026-08-08 — Jornada adaptativa no Personalizado solo

- Comportamento: o Personalizado solo passa pelo mesmo mural cinematográfico
  de cinco posts antes do board completo. A animação, o percurso da câmera e a
  ordem dos posts permanecem iguais. Personalizado 1v1 continua no fluxo da
  Competição e não usa o mural entre as pernas.
- Primeiro post: mantém uma foto representativa por cidade. Três cidades usam
  uma composição espaçada; seis preservam a composição anterior; nove usam
  uma grade artesanal 3×3 sem repetir posições.
- Segundo post: contador, rótulo acessível e marcadores acompanham o total real
  de 3, 6 ou 9 rodadas. Nove marcadores se organizam em duas linhas para não
  comprimir o restante do post.
- Áudio: no Personalizado solo, o cue final também fica pendente durante a
  jornada e toca uma única vez quando o board completo entra na tela.
- Arquivos: `App.tsx`, `PostMatchJourney.tsx`,
  `PostMatchJourney.module.css`, testes de App/Result/Journey e este guia.
- Validação: `content:check`, `audio:check`, typecheck/build, lint e 203 testes
  Vitest. No navegador, o cenário de nove cidades exibiu os marcadores em duas
  linhas sem sobreposição e não gerou erros ou avisos no console.

### 2026-08-08 — Ranking local do Personalizado solo

- Correção: o Personalizado solo deixou de enviar `skipRanking`, permitindo que
  o terceiro post receba posição e linhas reais em vez do estado vazio.
- Isolamento: cada combinação de modo base, rodadas, tempo, dicas, fotos e
  relógio total recebe uma chave local própria. Assim, uma partida personalizada
  não altera os rankings fixos de seis rodadas do Clássico e do Desafio e também
  não é comparada com outra configuração personalizada incompatível.
- Competição: as pernas 1v1 continuam sem ranking individual; os placares de
  handoff e resumo da disputa permanecem como fonte oficial desse fluxo.
- Arquivos: `App.tsx`, `finish-match.ts`, `persistence/ranking.ts`, testes dessas
  áreas e este guia.
- Validação: `content:check`, `audio:check`, typecheck/build, lint, 30 testes
  focados e a suíte completa com 205 testes Vitest aprovados. A suíte completa
  foi repetida com um worker após dois timeouts de concorrência; os dois testes
  também passaram isoladamente.


### 2026-08-09 — Merge do snapshot externo da jornada pós-partida

- Integração: o ZIP do colaborador foi tratado como um overlay sobre o commit
  `a93a69f`, inferido por comparação byte a byte: 793 arquivos em comum eram
  idênticos, 12 foram modificados, 21 adicionados e os quatro arquivos do reveal
  anterior foram removidos. `node_modules/`, `dist/`, `.wrangler/` e todos os
  arquivos inalterados ficaram fora do merge.
- Comportamento incorporado: jornada cinematográfica antes do board em partidas
  solo, cue final adiado até a abertura do board e ranking do Personalizado
  isolado pela combinação de regras. Competição continua sem a jornada.
- Revisão: a documentação obsoleta de `ResultExperience` foi alinhada ao
  Personalizado adaptativo. Os cinco PNGs novos foram inspecionados e ganharam
  um README de proveniência; autoria/licença precisa ser confirmada antes da
  publicação e foi adicionada ao checklist de release.
- Validação: `npm run qa:local` aprovado após instalar os navegadores locais do
  Playwright: conteúdo e áudio válidos, build/typecheck, lint, 205 testes Vitest
  e matriz E2E com 192 aprovados/80 pulados conforme os projetos aplicáveis.
  Smoke real adicional em Chromium desktop e mobile confirmou canvas 4200×2400,
  assets sem 404, ausência de overflow horizontal e console sem erros.
- Limites: a jornada dura cerca de 22–27 segundos se não for pulada e usa um
  canvas grande mais PNGs sem variantes responsivas. Antes do release ainda são
  necessários playtest em aparelhos reais, verificação de fluidez/memória e a
  confirmação de direitos dos assets registrada acima.


### 2026-08-09 — Fechamento confiável dos avisos de coleção

- Problema: o aviso de Fetimon/dica aparecia visualmente sobre algumas camadas,
  mas o clique no `×` era interceptado. Um `<dialog>` modal torna o restante do
  documento inerte; a jornada pós-partida e a folha de dicas também possuíam
  camadas acima do `z-index` anterior do aviso.
- Correção: `CollectionNotice` é portalado temporariamente para o diálogo ativo
  e volta ao shell quando ele fecha. Fora de diálogos, o aviso usa a camada
  global 1000. Durante `PostMatchJourney`, ele sobe para não cobrir o botão
  “Pular animação”. A fila e a animação de saída de 220 ms foram preservadas.
- Regressão: o E2E de Coleção agora encontra um Fetimon dentro do visualizador,
  fecha o aviso com um clique real (sem `force`) e exige sua remoção tanto no
  desktop quanto no mobile.
- Validação: `npm run qa:local` aprovado — conteúdo/áudio, build/typecheck, lint,
  205 testes Vitest e matriz Playwright com 192 aprovados e 80 pulados conforme
  a aplicabilidade dos projetos.

### 2026-08-09 — Fetimons mais raros no Clássico

- Balanceamento: a chance determinística por foto caiu de 22% para 12%. Em uma
  partida de seis cidades com as duas fotos vistas, a média teórica passa de
  2,64 para 1,44 encontros; a probabilidade de três ou mais cai de cerca de 51%
  para 17%. Não foi adicionado limite artificial por partida.
- Escopo: somente `FETIMON_SPAWN_CHANCE_PERCENT` e sua documentação mudaram.
  Challenge continua sem Fetimons; posições, identidade sorteada, reencontros e
  chance de dica grátis permanecem iguais.
- Validação: conteúdo e áudio, build/typecheck, lint e os 205 testes Vitest
  aprovados; teste focado de spawn confirmou a nova taxa configurada.


### 2026-08-09 — Revisão editorial e expansão para 37 cidades

- Problema editorial: qualidade técnica e licença não garantiam uma boa
  representação. Santa Rita do Sapucaí usava duas imagens do Inatel, enquanto
  outros pares repetiam cachoeira, igreja ou paisagem genérica sem mostrar
  dimensões complementares da cidade.
- Santa Rita: o frame principal do Inatel foi preservado, mas a microeletrônica
  deu lugar ao Rio Sapucaí e à paisagem urbana. Dicas e curiosidade agora
  combinam rio, Vale do Sapucaí, educação e tecnologia.
- Expansão: foram acrescentadas Brazópolis, Cristina, Piranguinho, Guaxupé,
  Guapé, Cambuquira e Carrancas. O catálogo passou de 30/60 para 37 cidades e
  74 imagens. Cada nova cidade combina ciência, cultura, memória, patrimônio ou
  natureza em dois frames distintos; as falas raras também cobrem os sete IDs.
- Proveniência: os 15 ativos novos/substituídos vêm de páginas de arquivo do
  Wikimedia Commons, com domínio público, CC0, CC BY ou CC BY-SA. Originais,
  autores, licenças, dimensões, recortes e fontes factuais estão registrados em
  `source/assets/city_images/sources.json` e
  `research/minasguess-editorial-expansion-37.md`. A allowlist passou a aceitar
  explicitamente CC BY-SA 2.5 para a Matriz de Piranguinho, sem rebatizar a
  licença.
- Pipeline: contratos, schema, checagens, coleção, créditos, limite do core e
  matriz E2E acompanham 37 cidades/74 assets. O gerador produziu 444 variantes
  responsivas e 74 fallbacks; oito seeds determinísticos cobrem as 37 cidades.
- Validação: `npm run qa:local` passou. `content:check`, `audio:check`,
  build/typecheck, lint e os 205 testes Vitest ficaram verdes; a matriz
  Playwright terminou com 192 aprovados e 80 pulados por aplicabilidade.
  `test:e2e:content` percorreu as 37 cidades nas duas fotos, dicas,
  curiosidades e créditos em 1280×800 e 360×740.
- Próximos lotes: Extrema, Campanha, Maria da Fé, Alfenas, Gonçalves, Andradas,
  Carmo de Minas e Três Pontas continuam priorizadas para pares menos
  repetitivos. Cruzília é a próxima cidade candidata; não foi ativada sem os
  dois originais locais completos. A conferência em aparelhos reais continua
  obrigatória antes da publicação.

### 2026-08-10 — Santuário como segunda pista de Santa Rita

- Correção editorial: a busca ampliada nas quatro páginas de resultados do
  Flickr com licenças abertas encontrou uma pista local melhor que o Rio
  Sapucaí. O segundo frame agora mostra o Santuário de Santa Rita de Cássia;
  Inatel + Santuário combina tecnologia e patrimônio identificável.
- Proveniência: foto de Fora do Eixo, identificada na própria página como
  Santuário de Santa Rita de Cássia, Coletivo Roda D'água e Santa Rita do
  Sapucaí-MG. O Flickr declara CC BY-SA 2.0; o original 5184×3456 foi recortado
  para 1290×1006 sem ampliação. URL, licença, autoria, crédito e processamento
  estão em `source/assets/city_images/sources.json` e na pesquisa editorial.
- Arquivos: imagem fonte, registro de direitos, dicas, curiosidade, observação
  editorial, pesquisa, testes de conteúdo/aplicação e derivados gerados foram
  atualizados. O teste de créditos aceita Flickr somente como página de origem
  HTTPS revisável; continua bloqueando qualquer indicação de “All rights
  reserved”.
- Validação: `npm run content:generate` produziu 37 cidades, 74 assets, 444
  variantes e 74 fallbacks. `npm run qa:local` passou com conteúdo/áudio,
  build/typecheck, lint, 205 testes Vitest e 192 E2E aprovados/80 pulados.

### 2026-08-10 — Replay adaptativo e alternativas variadas

- Núcleo: cada partida recebe um `RoundPlan` congelado antes do primeiro render.
  A posição correta é embaralhada, três distratores são sorteados de um pool
  editorial de seis cidades ativas e a foto inicial alterna conforme todas as
  fotografias efetivamente vistas. Dicas, relógio e navegação não refazem
  sorteios; o reducer permanece
  determinístico para o plano recebido.
- Seleção: cidades da partida imediatamente anterior perdem prioridade enquanto
  houver alternativas. Cidades inéditas entram primeiro; erros e baixa exposição
  aumentam a chance de retorno após o intervalo de recência. O sorteio continua
  sem cidades duplicadas e respeita 3/6/9 rodadas do Personalizado.
- Conteúdo: `classic_rounds.json` agora traz pools curados por ID, sempre entre
  as 37 cidades ativas. O pipeline bloqueia ID desconhecido, resposta dentro do
  próprio pool, duplicata, pool curto e alternativa textual fora do catálogo.
  Paraisópolis saiu do quarteto legado de Brazópolis porque não é cidade ativa.
  Nenhuma fotografia ou licença foi alterada; o catálogo continua com duas
  imagens por cidade, mas o contrato aceita de duas a quatro quando houver novo
  lote licenciado. Ambas as imagens atuais podem iniciar a rodada no Clássico.
- Persistência: `minasguess_replay_profile_v2` guarda contadores locais por
  cidade, erros, partida mais recente, foto inicial e todas as fotos vistas. A
  leitura migra `v1`; contribuições por resultado preservam atualizações de abas
  concorrentes que voltam a sincronizar. A gravação é tolerante a `localStorage`
  ausente/corrompido, idempotente e ignora rodadas ainda não apresentadas.
- Integração: o prefetch antecipa a primeira foto e acompanha a pista inicial
  planejada das rodadas seguintes. Quiz, feedback, áudio, Fetimons, ranking,
  carimbos, Desafio e Personalizado usam o plano sem mudar o visual congelado.
  Competição usa um plano independente do histórico solo; Challenge e regras
  com uma imagem continuam limitados à pista principal.
- Validação: `npm run qa:local` aprovado — 37 cidades, 74 assets, 444 variantes,
  74 fallbacks e 8 áudios; build/typecheck e lint verdes; 211 testes Vitest e
  192 E2E aprovados, com 80 pulados por aplicabilidade. A matriz E2E percorreu as
  37 cidades nas duas fotos em desktop e mobile, e o replay comprovou que a
  primeira cidade seguinte não repete as seis recém-jogadas.


### 2026-08-10 — Correções da revisão do replay adaptativo

- Exposição visual: o reducer registra, uma única vez por rodada, cada fotografia
  realmente apresentada. O resultado transporta essa lista e o perfil `v2`
  equilibra a próxima pista por exposição real; resultados antigos continuam
  usando a foto inicial como fallback.
- Persistência: `minasguess_replay_profile_v2` migra o agregado `v1` e mantém um
  ledger limitado de contribuições detalhadas por `resultId`. IDs já dobrados no
  baseline permanecem em um índice compacto separado, para uma aba antiga não
  reaplicar partidas depois da compactação. Abas com estados divergentes podem
  recompor e curar o agregado sem perder ou duplicar uma partida; leituras vazias
  e rotas técnicas continuam sem escrever no navegador. Metadados `v2`
  malformados não descartam um baseline válido.
- Modos: Competição e Personalizado 1v1 usam `startIndependent`, sem ler nem
  atualizar a aprendizagem solo. Ranking continua desligado nesses turnos, mas
  Carimbo, conquistas e Coleção preservam os efeitos anteriores.
- Seleção e alternativas: inéditas formam uma faixa explícita acima das cidades
  já vistas em 3/6/9 rodadas. Planos injetados só aceitam os três distratores do
  pool curado da própria cidade; o fallback legado sem plano permanece disponível.
- Conteúdo futuro: schema, pipeline, regras, reducer e Caderno aceitam de duas a
  quatro fotos contíguas por cidade, com um crédito único por ativo. A beta segue
  com 74 ativos, duas fotos por cidade e o Personalizado continua oferecendo 1/2,
  portanto não houve mudança visual nem inclusão de imagem sem direitos.
- Carregamento: inícios normais, replay e turnos 1v1 disparam o prefetch da foto
  inicial antes de publicar o novo estado; rodadas seguintes mantêm o prefetch
  planejado já existente.
- Validação: `npm run qa:local` aprovado — 37 cidades, 74 assets, 444 variantes,
  74 fallbacks e 8 áudios; build/typecheck e lint verdes; 221 testes Vitest
  e 192 E2E aprovados, com 80 pulados por aplicabilidade.

### 2026-08-10 — Correções finais da revisão antes do push

- Comportamento: a jornada pós-partida e o board final agora recebem foco no
  título durante a transição; Créditos e Caderno da Cidade exibem o tratamento
  aplicado a cada imagem publicada; abas antigas não duplicam contribuições de
  replay já compactadas.
- Arquivos: `PostMatchJourney.tsx`, `ResultExperience.tsx`, `Result.tsx`,
  schema/pipeline/atribuições de conteúdo, `Credits.tsx`, `CityNotebook.tsx`,
  `replay-profile.ts`, testes e este guia.
- Fluxo: a troca de estágio move o foco entre os dois `h1`; o pipeline leva o
  campo editorial `processing` da fonte ao pacote gerado e a tela o apresenta;
  a compactação registra os IDs dobrados e filtra contribuições obsoletas ao
  mesclar.
- Validação: `npm run qa:local` aprovado — 37 cidades, 74 assets, 444 variantes,
  74 fallbacks e 8 áudios; build/typecheck e lint verdes; 223 testes Vitest e
  192 E2E aprovados, com 80 pulados por aplicabilidade.
- Riscos ou limites: foco programático ocorre somente no percurso
  cinematográfico; prévias e competição continuam sem captura de foco. O índice
  de IDs compactados cresce mais devagar que o ledger completo, mas acompanha o
  histórico para garantir deduplicação exata entre abas muito antigas.

### 2026-08-12 — Expansão editorial para 40 cidades

- Expansão: o catálogo passou de 37/74 para 40 cidades e 80 imagens, ainda no
  recorte do Sul de Minas. Entraram Cruzília (Cine Vitória + Fazenda Traituba),
  Capitólio (cânion ao nível da água + mirante de Furnas) e Passos (Antigo
  Fórum + aéreo da Praça do Rosário e Casa da Cultura).
- Decisões de par: a Queijaria Cruzília ficou de fora porque o branding
  **CRUZÍLIA** é spoiler de quiz; queijos entram só no texto. Em Passos, a
  Avenida da Moda falhou a auditoria (rua comercial genérica); o segundo frame
  usa o aéreo da Praça do Rosário em vez de um segundo aéreo quase igual.
- Proveniência: os seis PNGs 1290×1006 vieram de originais Wikimedia Commons
  CC BY-SA 3.0/4.0, sem ampliação. Autores, páginas, URLs originais, recortes e
  fatos de apoio estão em `source/assets/city_images/sources.json` e
  `research/minasguess-editorial-expansion-40.md`.
- Pipeline: `CITY_COUNT`, schema, `MAX_CITY_COUNT`, checagens, Coleção,
  Créditos, falas raras e matriz E2E acompanham 40/80. O gerador produziu 480
  variantes e 80 fallbacks. Os oito seeds existentes ainda cobrem as 40
  cidades (Cruzília, Capitólio e Passos entram na sétima partida).
- Validação: `npm run qa:local` aprovado — 40 cidades, 80 assets, 480
  variantes, 80 fallbacks e 8 áudios; build/typecheck e lint verdes; 223
  testes Vitest e 192 E2E aprovados, com 80 pulados por aplicabilidade. A
  matriz percorreu as 40 cidades nas duas fotos, dicas, curiosidades e créditos
  em 1280×800 e 360×740.
- Próximos lotes: Extrema, Campanha, Maria da Fé e Alfenas continuam no backlog
  visual das cidades já ativas. Jacutinga e Muzambinho ficam reservadas até
  haver originais abertos suficientes e sem colisão de Cristo.

### 2026-08-12 — Auditoria 40 + textos (Luna max + Grok)

- Auditoria: 25+ filhos Grok 4.6 leram as 80 fotos e os textos; 4 `codex exec`
  `gpt-5.6-luna` reasoning max ficaram na checagem factual e nas candidatas.
  Relatório em `research/minasguess-editorial-review-40.md`.
- P0: o frame 0 de Machado é o Santuário de Brazlândia (DF), não o de Machado.
  Commons categoria Brazlândia + artigo da Wikipédia. Frame 1 (ponte) está
  certo. Foto não foi trocada nesta fase.
- Spoilers de nome (não trocados): Passa Quatro (“PASSA QUATRO” na estação) e
  Itajubá (toldos da UNIFEI). Trio Cruzília/Capitólio/Passos permanece KEEP.
- Textos aplicados: dica1 de Santa Rita sem “Vale do Sapucaí”; Três Pontas,
  Extrema, Gonçalves e Monte Sião (porcelana); 14 falas raras. Nenhuma cidade
  nova integrada — Muzambinho, Piumhi, Alpinópolis, Jacutinga e SSP
  BLOCKED/REJECTED; as outras ainda em pesquisa.

### 2026-08-12 — Expansão editorial para 46 cidades

- Expansão: o catálogo passou de 40/80 para 46 cidades e 92 imagens. Entraram
  Paraguaçu (Avião Monumento + Matriz), Conceição dos Ouros (Cruzeiro +
  polvilho Caribé), Ibiraci (Matriz + barragem Mascarenhas de Moraes), Bom
  Repouso (Nossa Senhora das Graças + Matriz São Sebastião e São Roque),
  Piranguçu (Pedra Vermelha + UHE São Bernardo recortada) e Delfim Moreira
  (Fábrica Colombo + festival/matriz).
- Recorte: ainda Sul de Minas. `MATCH_CITY_COUNT` permanece 6.
- Fora deste lote: Alterosa ficou sem reserva jogável; Itapeva, Andrelândia e
  Soledade de Minas continuam bloqueadas por foto.
- Proveniência: doze PNGs 1290×1006, 8-bit sRGB, sem upscale, a partir de
  originais Commons PD/CC BY/CC BY-SA. Créditos em
  `source/assets/city_images/sources.json`.
- Pipeline: `CITY_COUNT`, schema, checagens, Coleção, falas raras e matriz E2E
  acompanham 46/92. O gerador produziu 552 variantes e 92 fallbacks.
- Validação: `npm run qa:local` aprovado — 46 cidades, 92 assets, 552
  variantes, 92 fallbacks e 8 áudios; build/typecheck e lint verdes; 223
  testes Vitest e 192 E2E aprovados, com 80 pulados por aplicabilidade. A
  matriz percorreu as 46 cidades nas duas fotos, dicas, curiosidades e créditos
  em 1280×800 e 360×740.
- Sem commit.

### 2026-08-12 — Expansão editorial para 49 cidades

- Expansão: o catálogo passou de 46/92 para 49 cidades e 98 imagens. Entraram
  São Gonçalo do Sapucaí (Matriz + Festa do Rosário/congada), Poço Fundo
  (Cachoeira Grande + sede 2022) e São Sebastião do Rio Verde (Praça da Matriz
  + ponte metálica).
- Recorte: ainda Sul de Minas. `MATCH_CITY_COUNT` permanece 6.
  `MAX_CITY_COUNT` permanece 40.
- Fora deste lote: Natércia, Botelhos, Guaranésia, Juruaia, São Vicente de
  Minas, Santana da Vargem e Conceição das Pedras não fecharam reserva ou
  caíram por sobreposição/spoiler.
- Proveniência: seis PNGs 1290×1006, 8-bit sRGB, sem upscale, a partir de
  originais Commons CC BY-SA. Créditos em
  `source/assets/city_images/sources.json`.
- Pipeline: `CITY_COUNT`, schema, checagens, Coleção, falas raras e matriz E2E
  acompanham 49/98. O gerador produziu 588 variantes e 98 fallbacks.
- Validação: `npm run qa:local` aprovado — 49 cidades, 98 assets, 588
  variantes, 98 fallbacks e 8 áudios; build/typecheck e lint verdes; 223
  testes Vitest e 192 E2E aprovados, com 80 pulados por aplicabilidade. A
  matriz percorreu as 49 cidades nas duas fotos, dicas, curiosidades e créditos
  em 1280×800 e 360×740.
- Sem commit.

### 2026-08-12 — Expansão editorial para 50 cidades

- Expansão: o catálogo passou de 49/98 para 50 cidades e 100 imagens. Entrou
  Arantina (cruzamento ferroviário + torres da antiga Cerâmica Nossa Senhora
  Aparecida). Dual-KEEP: lote NI READY + recorte PR + review QN KEEP-READY +
  checagem parental do 360×740 (`FERREA` e trilhos visíveis).
- Recorte: ainda Sul de Minas. `MATCH_CITY_COUNT` permanece 6.
  `MAX_CITY_COUNT` permanece 40.
- Fora deste lote: São Tomás de Aquino ficou `BLOCKED-PHOTOS`. Natércia,
  Botelhos, Guaranésia e Juruaia continuam sem reserva distinta.
- Proveniência: dois PNGs 1290×1006, 8-bit sRGB, sem upscale (PD + CC BY-SA
  3.0). Créditos em `source/assets/city_images/sources.json`.
- Pipeline: `CITY_COUNT`, schema, checagens, Coleção, falas raras e matriz E2E
  acompanham 50/100. O gerador produziu 600 variantes e 100 fallbacks.
- Validação: `npm run qa:local` aprovado — 50 cidades, 100 assets, 600
  variantes, 100 fallbacks e 8 áudios; build/typecheck e lint verdes; 223
  testes Vitest e 192 E2E aprovados, com 80 pulados por aplicabilidade. A
  matriz percorreu as 50 cidades nas duas fotos, dicas, curiosidades e créditos
  em 1280×800 e 360×740.
- Sem commit.

### 2026-08-12 — Recrop live: Delfim Moreira (COLOMBO no 360)

- Comportamento: o frame 0 da Fábrica Colombo foi recortado de novo (PV-B)
  para o letreiro COLOMBO e as pilastras verdes sobreviverem no 360×740.
  Dual KEEP: recorte PV + review QO. O festival/matriz (frame 1) não mudou.
- Arquivos: `source/images/img_delfim_moreira-animation 1-000.png`,
  `source/assets/city_images/sources.json`, este guia.
- Sem commit.

### 2026-08-13 — Skill de expansão: não reabrir poço vazio

- Processo: `~/.codex/skills/expand-minasguess-cities/SKILL.md` passou a
  proibir reabrir cidade `BLOCKED-*` sem fonte nova (original aberto inédito,
  autorização escrita ou marco ainda não recusado). O contrato é o mesmo no
  Codex CLI e no Command Code; task longa não cria fotografia aberta.
- Também ficou explícito: pergunta `Onde é esse lugar?`; distratores só com
  IDs live; `360×740` elimina KEEP de papel; duas finais sem reserva
  continuam `BLOCKED-PHOTOS` até o owner dispensar.
- Sem alteração de catálogo. Sem commit.

### 2026-08-13 — Commit da expansão 50/100

- O lote 40→50 (Cruzília, Capitólio, Passos, Paraguaçu, Conceição dos Ouros,
  Ibiraci, Bom Repouso, Piranguçu, Delfim Moreira, São Gonçalo do Sapucaí,
  Poço Fundo, São Sebastião do Rio Verde, Arantina) foi commitado com fontes,
  derivados, schema `50/100–200`, testes e docs. `MATCH_CITY_COUNT` continua 6;
  `MAX_CITY_COUNT` continua 40 (teto do Personalizado; a UI oferece 3/6/9).
- Fora do commit: `research/_luna_scan` (~8.7 GB), `_grok_review`,
  `cruzilia_images` e JSONs `_expansion_*`. Esses caminhos passaram a ser
  ignorados no `.gitignore`.
- P0 residual: o frame 0 de Machado continua sendo o Santuário de Brazlândia
  (DF). Não foi trocado neste commit.

### 2026-08-13 — Machado frame 0: Prainha no lugar de Brazlândia

- Comportamento: o Challenge/frame 0 deixou o `File:Fachada Santuario Menino
  Jesus.jpg` (Brazlândia-DF) e voltou a usar a Prainha aérea do banco da
  equipe (`Banco de imagens/Machado/Prainha.png`, 1290×1006, sem upscale).
  Frame 1 permanece a Ponte do Rio Sapucaí.
- Pipeline: `team-submission` + licença `Authorized original` passaram a ser
  aceitos, com URL no repositório do projeto. Dicas, curiosidade e fala rara
  citam Prainha + ponte, não o santuário.
- Validar com `content:generate` e a suíte local.

### 2026-08-13 — Polish: cartão de share e Coleção

- Comportamento: o Resultado tenta compartilhar um PNG com mascote e placar,
  sem nome de cidade; o texto continua como fallback. O hero da Coleção fica
  título + uma linha. A Home permanece a landing original.
- Arquivos: `Collection.tsx` / `Collection.module.css`, `result-share.ts`,
  `result-share-card.ts`, `Result.tsx`, testes, este guia.
- Validação: `npm run qa:local`.
- Sem Maps, contas, mute, música, lobby, nem atalho do hero para o Clássico.

### 2026-08-13 — Share: um cartão, não duas imagens

- Comportamento: o PNG de resultado deixa de ir com `url` separado no
  `navigator.share`. Copiar/colar no WhatsApp não puxa mais a imagem OG
  junto do cartão; o link continua na legenda.
- Arquivos: `result-share.ts`, testes, este guia.
- Validação: vitest de share + e2e `result-share`.

### 2026-08-13 — Home: volta ao original

- Comportamento: a Home volta à landing do `main` — hero emoldurado,
  timeline Observe/Compare/Escolha/Descubra e cards de modo com selo e
  eyebrow. Todas as tentativas desta conversa (cartaz, placa, rodada de
  mentira, três batidas, chips) saem.
- Arquivos: `Home.tsx` / `Home.module.css`, `App.test.tsx`, e2e home/mobile,
  este guia.
- Validação: vitest App + e2e home/mobile.

### 2026-08-16 — Home: “Como funciona” ensina o olho

- Comportamento: a seção deixa o manual Observe/Compare/Escolha/Descubra e
  passa a mostrar quatro recortes do catálogo — igreja, serra, cafezal,
  detalhe. Sem número, sem mascote professor, sem regra de modo. Fecha com
  “quatro cidades, uma certa”. Hero, modos e “Jogar agora” não mudam. As
  cidades-fonte não são nomeadas (Lavras, Camanducaia, Carmo de Minas,
  Cambuquira; nunca Poços).
- Arquivos: `home-look-cues.ts`, `Home.tsx` / `Home.module.css`,
  `ResponsiveImage.tsx` (alt opcional), testes, este guia.
- Validação: vitest Home/look-cues + e2e home/mobile.
- Sem tutorial jogável, lobby, cartaz, nem atalho do hero para o Clássico.

### 2026-08-16 — Home: timeline de novo, mais leve

- Comportamento: “Como funciona” volta ao loop Observe / Compare / Escolha /
  Descubra em trilho vertical. Sai a grade de recortes. Cada passo fica com
  uma frase; some a linha em caixa-alta. Mascote continua, menor. Modos
  seguem 2×2; esta seção não copia esse grid.
- Arquivos: `Home.tsx` / `Home.module.css`, testes, este guia. Removidos
  `home-look-cues.ts` e o teste da grade.
- Validação: vitest Home + e2e home/mobile.

### 2026-08-16 — Auditoria Luna: fotos vagas do catálogo

- Processo: três `codex exec` `gpt-5.6-luna` `xhigh` leram os 100 fallbacks
  em lotes A/B/C. Semente: `carmo-de-minas-1` (cafezal; reclamação de
  jogadores) e `camanducaia-2` (vale). Relatórios em
  `research/_luna_scan/vague-photos/`. Sem swap live nesta onda.

### 2026-08-16 — Home: timeline larga

- Comportamento: “Como funciona” ganha escala e usa a largura do desktop —
  quatro colunas ligadas por um trilho, títulos e mascotes maiores. No
  telefone continua vertical. Sem grade 2×2 e sem recortes de foto.
- Arquivos: `Home.module.css`, este guia.
- Validação: e2e home/mobile.

### 2026-08-16 — Substitutas (pesquisa; sem swap)

- Processo: `gpt-5.6-sol` low + inspeção do parent. Candidatas em
  `research/_luna_scan/vague-photos/substitutas-sol.md`. Prioridade:
  `passa-quatro-1` e `monte-siao-1` (spoiler); `carmo-de-minas-1` e
  `camanducaia-2` (vagueza). Catálogo live intacto.

### 2026-08-16 — Jornada: enxugamento revertido

- Comportamento: a tentativa de encurtar o mural (relógio, folhas, câmera,
  tipo) voltou ao estado anterior (~22–27 s). O recorte fica com o Pablo.
- Sem mudança de fluxo, posts ou Resultado.

### 2026-08-16 — Logo: tentativa revertida

- Comportamento: a marca volta ao wordmark anterior (Minas em Tinta, Guess em
  Latão, sem pino e sem mascote na navbar). Favicon, monograma, ícones e OG
  também. A designer entrega um kit pronto (lockup, favicon, app icon, OG).

### 2026-08-16 — Quatro fotos do catálogo trocadas

- Comportamento: saem o letreiro de Passa Quatro, a etiqueta de Monte Sião,
  o cafezal genérico de Carmo e o vale de Camanducaia. Entram Maria Fumaça
  332, Cerâmica 04, Coreto Chico Cascateiro (sem a data) e o chalé de Monte
  Verde. O segundo frame de cada cidade e os textos das rodadas não mudam.
- Arquivos: quatro PNGs em `source/images/`, `sources.json`, derivados via
  `content:generate`, este guia.
- Validação: `content:generate` e `content:check` — 50/100, 600 variantes.
- Fora: demais igrejas/praças marcadas como vagas pela auditoria Luna.

### 2026-08-16 — Modos com hierarquia

- Comportamento: Clássico e Desafio ficam na fileira de cima; Competição e
  Personalizado viram cards compactos embaixo. Saem os selos 01–04. Na Home
  do telefone some a faixa horizontal de quatro iguais. “Jogar agora”
  continua abrindo a seleção de modo. Copy dos cards não muda.
- Arquivos: `mode-copy.ts`, Home e ModeSelection (+ CSS), testes, e2e
  home/mobile, este guia.
- Validação: vitest Home/ModeSelection/App + e2e home/mobile.
- Fora: atalho do hero para o Clássico, jornada, logo, fotos.

### 2026-08-16 — Modos como lista / cardápio

- Revertido: o owner rejeitou a lista seca.

### 2026-08-16 — Segundo lote de fotos vagas

- Comportamento: saem o cafezal/serra sem as três pontas, o vale de
  Andradas, os parapentes sobre eucalipto, o panorama sem Pedra Aguda e a
  Mantiqueira da BR-354. Entram a Serra de Três Pontas (WOtP), a vista
  urbana de Andradas (PD), a decolagem no Pico do Gavião, o centro de
  Itajubá com a pedra e a Pedra do Picu (sem a data). Textos e o outro
  frame de cada cidade não mudam. Gonçalves-2 não tinha substituta melhor.
- Arquivos: cinco PNGs em `source/images/`, `sources.json`, derivados via
  `content:generate`, este guia, `source/README.md`.
- Validação: `content:generate` e `content:check` — 50/100, 600 variantes.

### 2026-08-16 — Compartilhar carimbo da Coleção

- Comportamento: no Caderno de uma cidade descoberta, “Compartilhar
  carimbo” manda um PNG (ou o texto) com o nome dessa cidade, a
  curiosidade e o selo. Cidades bloqueadas continuam sem nome. O arquivo
  de share não leva `url` separado, para o WhatsApp não puxar a imagem OG.
- Arquivos: `city-share.ts`, `city-share-card.ts`, `CityNotebook`, testes,
  e2e collection, este guia.
- Validação: vitest city-share + Collection; e2e collection no desktop-low.

### 2026-08-16 — Descubra no Quiz

- Comportamento: depois de responder, o título da rodada vira o nome da
  cidade (“Você descobriu” / “A cidade era”). A foto e a bolha de
  curiosidade ficam no quadro. O painel de feedback perde a caixa e só
  confirma o desfecho. Sem tutorial e sem mudar o relógio de continuar.
- Arquivos: `Quiz.tsx` / `Quiz.module.css`, `quiz-feedback-copy.ts`,
  testes, este guia.
- Validação: vitest App + quiz-feedback-copy; e2e classic/mobile do Quiz.

### 2026-08-16 — Home só Jogar agora + ficha na seleção

- Comportamento: a Home deixa de mostrar os quatro modos. “Jogar agora”
  (hero, fecho de Como funciona, CTA final) e o item Modos da navbar
  abrem `?screen=modes`. Lá, um índice de nomes troca uma ficha única;
  Clássico já vem selecionado. O CTA da ficha começa o modo ou abre o
  setup. Sem arte por modo.
- Arquivos: Home, ModeSelection (+ CSS), App, testes, e2e, este guia.
- Validação: vitest Home/ModeSelection/App + e2e home/mobile.

### 2026-08-16 — Playtest Luna: lote filtrado

- Processo: 11 `codex exec` `gpt-5.6-luna` xhigh (10 lentes + revisão do
  diff desta árvore). Relatórios em `research/_playtest/`. O parent
  filtrou gosto, feature e item congelado.
- Comportamento: curiosidade/dicas/fala rara de Carmo passam a falar do
  coreto e da matriz, não do cafezal removido; o painel Descubra diz
  “Saiba mais” sem repetir o nome; o hero da Coleção recupera o eyebrow;
  Compartilhar/Fechar do Caderno ficam lado a lado; voltar da Coleção não
  reinicia a jornada; tabs da seleção andam com setas; timeout total do
  Desafio entra no histórico; erro/timeout mostra 0 pontos na rodada;
  dicas empilham no telefone; crédito do visualizador volta a 44px.
- Fora: placar da Competição visível no handoff (1v1 no mesmo aparelho),
  avatares Fetimon, nomes livres, rótulo do Personalizado vs preset,
  janela de 50 ms do timer, anel de foco 4px, `<main>` duplo.
- Arquivos: `classic_rounds.json` + manifesto, `city-rare-lines.ts`,
  Quiz, Collection/Caderno/ImageViewer CSS, ModeSelection, App,
  `reducer.ts`, testes, este guia.
- Validação: `content:generate` 50/100; vitest ModeSelection/App/núcleo.

### 2026-08-16 — Docs para handoff (Pablo / agentes)

- Comportamento: `AGENTS.md` e o README passam a descrever o estado vigente
  (Home sem modos, ficha, Descubra, dois shares, jornada do Pablo). Este
  guia ganha a seção “Estado vigente” no topo e o share do carimbo na
  seção de interface.
- Arquivos: `AGENTS.md`, `README.md`, `public/result-journey/README.md`,
  template de PR, este guia.
- Sem mudança de jogo.

### 2026-08-16 — Refactor incremental do App e lint verde

- Estrutura: `App.tsx` continua compondo telas e fluxos, mas a montagem do
  runtime, as rotas técnicas, o ciclo de vida do áudio e relógio/prefetch de
  rodada agora vivem em módulos próprios sob `src/app/`. O arquivo caiu de
  845 para 669 linhas, sem mudar interface, regras, persistência ou jornada.
- Lint: o driver `research/_playtest/verify-fixes.mjs` declara corretamente
  globals de Node e navegador, em vez de quebrar o gate global.
- Arquivos: `eslint.config.js`, `App.tsx`, `runtime.ts`, `routes.ts`,
  `use-user-audio.ts`, `use-round-runtime.ts`, testes de rotas e este guia.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck e lint;
  239 testes Vitest; E2E 192 aprovados e 80 pulados pela matriz, incluindo
  Chromium, Firefox e WebKit.

### 2026-08-16 — Finalização canônica e testes com mais sinal

- Estrutura: `finishMatch` passa a aplicar a mesma tentativa a ranking,
  carimbo, conquistas, replay e segredos. `App.tsx` não reconstrói mais esse
  registro nem chama a data duas vezes; continua responsável apenas por estado
  React, cue adiado e transição da competição.
- Proteção: o teste de arquitetura percorre todos os `.ts` produtivos do
  `game-core`, não apenas o barrel `index.ts`.
- Testes: adapters do jsdom mantêm Canvas indisponível e mídia inofensiva sem
  despejar dezenas de mensagens “not implemented”; o navegador real continua
  coberto pelo Playwright.
- Arquivos: `finish-match.ts` e teste, `App.tsx`, `architecture.test.ts`,
  `test/setup.ts` e este guia.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck e lint;
  239 testes Vitest; E2E direcionado de Clássico, Desafio e Coleção com 14
  aprovados e 6 pulados pela matriz em desktop-low/mobile.

### 2026-08-16 — Skills locais removidas

- Ferramentas: removidos `.agents/skills/` e `skills-lock.json`, resíduos da
  instalação por `npx` que já havia sido desativada. Nenhum arquivo era usado
  pelo build, testes ou runtime, e não restaram referências ativas.
- Recuperação: todos os arquivos removidos eram versionados e continuam
  recuperáveis pelo histórico Git.
- Sem mudança de jogo, interface ou conteúdo.
- Validação: conteúdo e áudio, build/typecheck, lint e 239 testes Vitest.

### 2026-08-16 — Carregamento e timer mais leves

- Imagens: o prefetch da próxima pista fornece `srcSet`/`sizes`; o navegador
  escolhe AVIF 480, 960 ou 1280 conforme tela e densidade, sem fixar 1280.
- Fontes: sete TTF foram convertidos para WOFF2 completos. Os originais saíram
  da pasta pública e permanecem em `assets/font-sources/` para manutenção.
- Chunks: Resultado/jornada, Coleção, Créditos, Personalizado e telas da
  Competição carregam sob demanda. Cada uma possui fallback próprio; Home e
  Quiz ficam fora do `Suspense`. O Resultado é antecipado ao iniciar a partida.
- Timer: o intervalo de 50 ms virou um scheduler único de vida longa, com passo
  máximo de 120 ms e antecipação por deadlines. Hint, pista e resposta não o
  reiniciam; o delta real não perde o trecho anterior à ação.
- Visual, regras, conteúdo, persistência e assets da jornada não mudaram.
- Arquivos: `asset-loader.ts`, `use-round-runtime.ts`, `lazy-screens.ts`,
  `App.tsx`, fontes/CSS, testes e este guia.
- Resultado medido: fontes públicas caíram de ~1,6 MiB em TTF para ~688 KiB
  em WOFF2; o chunk inicial foi de 664,32 para 564,48 kB e o CSS inicial de
  173,82 para 74,92 kB. O build ainda avisa que o JS inicial supera 500 kB.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck e lint;
  239 testes Vitest; E2E direcionado de marca, Clássico e Coleção com 10
  aprovados e 6 pulados por aplicabilidade em desktop-low/mobile.

### 2026-08-16 — Correção do scheduler e dos fallbacks tardios

- Bug: o timeout do relógio dependia do objeto `state`; alternar pistas a cada
  120 ms cancelava cada tick e congelava o countdown. `answer` e
  `navigate-image` também podiam descartar o tempo desde o último tick.
- Correção: o scheduler agora vive durante toda a fase de rodada/feedback,
  observa o estado por referência sem ser recriado e calcula `deltaMs` apenas
  pelo relógio. O tick leva o instante absoluto ao reducer.
- Proteção: testes de integração usam limites inferior e superior para cobrir
  navegação após 80 + 160 ms, tentativas de alternância em passos de 80 ms por
  ~1 s e resposta 80 ms depois do último tick no Desafio — as ações começam
  dentro da janela de 120 ms e detectam reset do scheduler, congelamento,
  descarte de gap e drenagem dupla, respeitando a guarda de navegação de 120 ms.
  Outro caso troca a pista 131 ms antes do deadline e exige timeout sem extensão.
  O reducer também possui contrato direto para `deltaMs` + `atMs` absoluto.
- Suporte: `createTestClock` concentra relógio injetado e avanço dos timers; o
  helper de pista sempre clica a opção realmente inativa, independente do plano.
- Carregamento: Home/Quiz saíram do boundary compartilhado; cada chunk tardio
  tem fallback próprio, e Resultado começa o preload na primeira rodada.
- Arquivos: `use-round-runtime.ts`, tipos/reducer do núcleo, `App.tsx`/CSS,
  testes e este guia. Sem mudança visual permanente ou na jornada do Pablo.
- Validação: lint verde; 45 arquivos e 244 testes Vitest aprovados.
- CI: o teste de `deltaMs` + `atMs` reutilizava uma variável estreita
  (`ActiveRoundState`) depois do `answer`; o typecheck do `tsc -b` falhava.
  As fases ficam em variáveis próprias (`active` / `answered` / `feedback`).

### 2026-08-19 — Protótipo de movimento do card fotográfico da Home

- Experimento: três direções descartáveis na Home real — pilha de fotografias,
  revelação granular e prévia guiada — selecionáveis por `?variant=` e por uma
  barra flutuante disponível somente em desenvolvimento.
- Comportamento: cada variante começa na pista 1, demonstra `1 → 2` uma vez e
  para. Escolha manual cancela os timers; movimento reduzido desativa tanto a
  automação quanto as transições.
- Limite: nenhuma direção foi promovida a produção. O playtest visual ainda
  precisa escolher a vencedora; jornada do Pablo, modos, conteúdo e assets não
  foram alterados.
- Arquivos: `Home.tsx`, `src/screens/home-motion-prototype/` e este guia.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck e lint;
  45 arquivos e 244 testes Vitest aprovados.
- Correção pós-playtest: a revelação granular agora herda a altura mínima do
  visualizador. Sem isso, suas duas imagens absolutamente posicionadas não
  participavam do layout e o grid colapsava, deixando somente a legenda.

### 2026-08-19 — Pilha fotográfica escolhida para a Home

- Decisão: o playtest escolheu a pilha de fotografias; revelação granular,
  prévia guiada, seletor flutuante e parâmetros `?variant=` saíram do código
  ativo, mas continuam preservados nos commits anteriores da branch.
- Interação: clicar ou acionar pelo teclado qualquer ponto da fotografia leva
  a foto atual para trás e promove a próxima. Depois da última, volta à
  primeira; não há mais switch no canto superior direito.
- Lista: a Home exibe quatro assets existentes e licenciados — Poços de Caldas
  1 e 2, Capitólio 1 e São Thomé das Letras 1. A lista é explícita em `App`,
  enquanto o componente continua aceitando qualquer quantidade de fotos.
- Desempenho e acesso: só a primeira imagem recebe carga eager/prioridade alta;
  as demais ficam lazy. A área clicável é um botão nativo de 44 px ou mais,
  anuncia a próxima pista e remove entrada/transição com movimento reduzido.
- Arquivos: `HomePhotoStack.tsx` e CSS, `Home.tsx`, `App.tsx`, testes e este
  guia. Jornada do Pablo, modos, conteúdo e assets permanecem inalterados.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck e lint;
  45 arquivos e 245 testes Vitest; E2E da Home aprovado em desktop e mobile.

### 2026-08-19 — Movimento sutil no fechamento da Home

- Decisão: os protótipos de filme, laboratório e projetor foram rejeitados e
  continuam preservados somente na branch `prototype/home-motion-closing`, no
  commit `503a986`. Nenhum seletor ou parâmetro de variante foi promovido.
- Comportamento: a estrutura e a copy originais de “Como funciona” permanecem.
  Ao entrar no viewport, as três ligações da timeline se desenham e os quatro
  mascotes sobem discretamente, em sequência. A revelação acontece uma vez por
  montagem; voltar à seção não reinicia a animação.
- Fecho: o link pequeno “Pronto? Jogar agora.” foi removido por repetir a ação.
  A faixa verde final sobe uma vez e apresenta mascote, texto e o CTA principal.
- Acesso e robustez: `IntersectionObserver` só coordena a entrada visual. Sem
  suporte ao recurso, ou com `prefers-reduced-motion: reduce`, o conteúdo nasce
  completamente visível e sem transições. Nenhum texto depende da animação.
- Arquivos: `Home.tsx`, `Home.module.css`, testes unitários/e2e e este guia.
  Pilha de fotografias, modos, conteúdo, assets e jornada do Pablo não mudaram.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck e lint;
  45 arquivos e 245 testes Vitest; quatro casos E2E da Home aprovados em
  desktop e mobile, incluindo movimento reduzido e revelação única.

### 2026-08-19 — Timeline sai; manifesto editorial entra

- Decisão pós-playtest: a timeline e as animações do commit `00b3592` foram
  rejeitadas. Elas permanecem apenas no histórico; nenhum hook, estado de
  revelação ou CSS de entrada continua na Home vigente.
- Comportamento: “Como funciona” e o painel verde “Pronto para jogar?” viraram
  um único fecho no fundo claro. O título é “Toda cidade deixa pistas.”, seguido
  por uma frase sobre arquitetura, relevo, vegetação e pequenos detalhes, além
  do CTA “Jogar agora”.
- Composição: tipografia editorial grande, bastante espaço em branco e somente
  o mascote `bussola`, estático e decorativo. A pilha fotográfica continua sendo
  o único movimento expressivo da Home. “Como jogar” na navbar virou “O jogo”.
- Arquivos: `Home.tsx` / `Home.module.css`, testes de Home/App/mobile e este
  guia. Modos, conteúdo, assets e jornada do Pablo não mudaram.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck e lint;
  45 arquivos e 245 testes Vitest; Home e contratos mobile aprovados por E2E em
  desktop e mobile.

### 2026-08-19 — Mascote alinhado ao manifesto

- Layout: no desktop, o mascote `bussola` fica centralizado verticalmente com o
  bloco de título, texto e CTA à sua esquerda. Ele não fica mais apoiado no
  rodapé; no mobile, texto e mascote continuam empilhados.
- Arquivos: `Home.module.css`, E2E da Home e este guia.
- Validação: gates locais e E2E desktop/mobile.

### 2026-08-20 — Protótipo tátil do disco de modos

- Decisão de playtest: palco editorial, faixa de seleção e modo em foco foram
  rejeitados por parecerem quadrados, poluídos e desorganizados. Eles continuam
  preservados na branch `prototype/mode-selection-editorial`, commit `b2c4cc4`.
- Experimento: `?screen=modes&variant=dial` mostra, somente no servidor de
  desenvolvimento, uma única direção baseada num disco físico. O build de
  produção e `?screen=modes` sem a variante continuam com a seleção estável.
- Hierarquia: as quatro opções ficam permanentemente no próprio disco, com
  Clássico e Desafio acima e Competição e Personalizado abaixo. Todas usam a
  mesma cápsula; não há mais bandeja, disclosure ou estado adicional.
- Composição: o nome do modo é o único texto de impacto. “Escolha o modo” virou
  uma etiqueta contextual no próprio bloco de detalhes, e a promessa usa a
  tipografia de corpo em tamanho menor. O prefixo “Modo” saiu do detalhe ativo.
  Restam nome, promessa, resumo, regras em uma linha e CTA em cápsula, sem
  cards, grades, mascotes, fotos ou títulos repetidos.
- Interação: clicar no modo apenas inspeciona; o ponteiro gira para uma das
  quatro posições por 240 ms e somente o CTA inicia ou configura.
  Setas/Home/End, foco, tablist/tabpanel e `prefers-reduced-motion` continuam
  cobertos.
- Responsivo: a composição cabe sem overflow em 1440×960 e 1280×720. Em
  tablet e telefone ela empilha, mantém alvos de pelo menos 44 px e permite
  rolagem vertical sem overflow horizontal quando a altura exigir.
- Arquivos: `ModeSelection.tsx`, `src/screens/mode-selection-dial-prototype/` e
  este guia. Copy, conteúdo, assets e jornada do Pablo não mudaram.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck e lint;
  45 arquivos e 245 testes Vitest; smoke de layout, clique, teclado, foco,
  movimento reduzido e CTAs; E2E da Home em desktop e mobile.

### 2026-08-20 — Quiz como ficha de palpite tátil

- Hierarquia: fotografia, pergunta e cidade revelada continuam sendo os
  protagonistas. “Rodada 01” sai da ficha porque já existe no cabeçalho; os
  pontos viram um selo compacto e o status de resposta fica subordinado.
- Escolha: as quatro cidades deixam a lista retangular compartilhada e passam a
  usar cápsulas independentes, com marcador circular, sombra curta, nomes que
  quebram linha e alvos de pelo menos 44 px.
- Dica: o comportamento não muda. A folha aparece como um único bilhete sobre a
  ficha, cobre visualmente o conteúdo de fundo, mantém custo, próxima dica,
  foco inicial e Escape, e devolve o foco ao controle que a abriu.
- Feedback: a altura do desktop continua estável para a fotografia não saltar.
  Cidade, comparação das respostas, confirmação e CTA ocupam o centro da ficha;
  no telefone seguem o fluxo natural. “Saiba mais” fica somente na fotografia,
  ao lado da fonte e da curiosidade.
- Escopo: reducer, timers, regras, conteúdo, imagem, cabeçalho, viewer,
  curiosidade e jornada do Pablo não mudaram.
- Arquivos: `Quiz.tsx`, `Quiz.module.css`, E2E Classic/acessibilidade e este
  guia.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  245 testes Vitest; E2E Classic, Challenge, mobile, acessibilidade e matriz das
  50 cidades; inspeção em 1280×720, 834×1112, 360×740 e 320×568.

### 2026-08-20 — Menos cápsulas e feedback mais direto no Quiz

- Forma: a borda externa da ficha, as alternativas e a folha de dica passam a
  usar cantos médios. Cápsulas ficam reservadas ao selo de pontos e aos botões,
  que são os elementos compactos ou acionáveis da composição.
- Comparação: depois da resposta, as duas alternativas relevantes recebem os
  rótulos explícitos “Seu palpite” e “Resposta correta” acima dos nomes. O
  marcador continua mostrando × ou ✓, sem mudar semântica nem ordem.
- Conclusão: acerto/erro, explicação curta e eventual “Fala da estrada” formam
  uma faixa com acento lateral; o CTA abaixo encerra a leitura da ficha.
- Responsivo: não há overflow horizontal em 393 px e o fluxo pode rolar
  verticalmente. Em 1280×720, ficha e CTA permanecem inteiros no viewport.
- Escopo: somente composição visual e rótulos de estado. Pontuação, reducer,
  timer, hints, conteúdo, foto, curiosidade e jornada do Pablo não mudaram.

### 2026-08-20 — Orçamento de movimento da interface

- Regra: cada tela ou resposta do jogador reserva movimento expressivo para um
  único gesto; cor, foco e pressão continuam como microtransições funcionais.
- Home: a pilha não anima ao montar. A troca de 520 ms ao clicar na fotografia
  continua sendo sua assinatura, com a mesma alternativa sem movimento.
- Quiz: a tela não desliza ao abrir. Depois da resposta, ficha, curiosidade,
  confirmação e CTA aparecem estáticos; a mudança de estado das alternativas é
  o único feedback animado. A folha de dica mantém sua entrada funcional.
- Resultado: a tela não repete uma entrada depois da jornada. Vitória usa 28
  partículas de confete, com término total abaixo de 4 s; derrota conserva apenas
  um assentamento curto no placar, sem balançar também o marcador.
- Limites: no disco oficial, somente o ponteiro responde à troca.
  `PostMatchJourney`, seus tempos, câmera, assets e botão de pular não mudaram.
- Proteção: `motion-budget.spec.ts` verifica Home, Quiz e Resultado em desktop
  baixo e telefone; os contratos existentes de `prefers-reduced-motion`
  continuam obrigatórios.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  245 testes Vitest; 15 E2E aprovados e 1 pulado por aplicabilidade entre
  desktop-low/mobile, incluindo fluxo Clássico e movimento reduzido.

### 2026-08-20 — Disco promovido e celebração recalibrada

- Correção de rota: o disco aprovado continuava limitado a
  `?screen=modes&variant=dial` em desenvolvimento, por isso a URL oficial ainda
  mostrava a seleção antiga. `?screen=modes` agora renderiza o disco em todos os
  ambientes; `variant` deixou de controlar essa tela.
- Limpeza: a antiga ficha lateral saiu do caminho ativo e seu CSS foi removido.
  O disco promovido vive em `src/screens/mode-selection-dial/`; o histórico Git
  preserva a direção anterior. Tablist, foco, teclado e CTA continuam iguais.
- Celebração: o corte de 39 para 18 partículas ficou fraco no playtest. O ponto
  vigente usa 28 partículas, opacidade de pico 0,95, rotação moderada e duração
  total máxima de aproximadamente 3,73 s.
- Movimento: a jornada do Pablo segue intacta e continua sendo a sequência
  longa. O confete é um reforço curto na tela seguinte, não outra jornada.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  245 testes Vitest; 29 E2E aprovados e 11 pulados por aplicabilidade em
  desktop-low/mobile, cobrindo layout, alvos, acessibilidade e movimento.

### 2026-08-20 — Protótipos híbridos dos setups

- Experimento: Competição e Personalizado ganharam três direções dev-only para
  comparação: Mesa, Bilhete e Estúdio. Os seis links diretos usam a própria
  rota de modos, um seletor flutuante recolhível e controles funcionais.
- Estrutura: Competição permanece em uma tela de confronto; Personalizado usa
  capítulos Base, Ritmo e Pistas, com resumo persistente. Não há movimento
  ambiente; somente transições funcionais de seleção e pressão.
- Fluxo: os previews mantêm opções, padrões, avatares e tipos vigentes. Seus
  CTAs removem os parâmetros temporários e entregam o mesmo setup real ao
  `App`, seguindo para handoff ou Quiz. O build de produção elimina o import
  condicionado por `import.meta.env.DEV`.
- Arquivos: `App.tsx`, `src/screens/setup-prototype/` e este guia. Setups
  oficiais, game-core, conteúdo, áudio, Quiz, Resultado e jornada do Pablo não
  mudaram.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  45 arquivos / 245 testes Vitest. Smoke em Chromium confirmou seis URLs,
  troca de links, capítulos, CTAs e ausência de overflow em 1440 × 960 e
  390 × 844.
- Riscos ou limites: são protótipos descartáveis, não uma decisão visual. O
  vencedor ainda precisa de playtest antes de promoção e testes E2E permanentes.

### 2026-08-20 — Mesa escolhida e nova rodada do Personalizado

- Decisão: Mesa (`prototype=competition&variant=tabletop`) é a direção escolhida
  para a Competição e ficou visual e funcionalmente intacta nesta rodada. Ela
  ainda é um preview dev-only; a promoção para o setup oficial é uma etapa
  separada.
- Personalizado: as três skins anteriores foram substituídas por três modelos
  de interação. Roteiro revela Base, Ritmo e Pistas uma etapa por vez; Frase
  torna os valores editáveis dentro de uma sentença; Disco mostra um índice
  compacto e concentra a edição em um controle físico por vez.
- Filosofia: todos usam fundo claro, verde somente como acento, hierarquia curta
  e conteúdo progressivo. Não há animação ambiente; seleção, foco e pressão são
  as únicas microtransições. No telefone, o seletor dev recolhido ocupa 52 px e
  deixa de cobrir o resumo e o CTA.
- Escopo: `SetupPrototype.tsx`, seu CSS module e este guia. `CompetitionSetup`,
  `CustomSetup`, core, conteúdo, áudio, Quiz, Resultado e jornada do Pablo não
  mudaram. O import continua condicionado a `import.meta.env.DEV`.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  45 arquivos / 245 testes Vitest. Smoke em Chromium cobriu progressão do
  Roteiro, edição da Frase, controle do Disco, 1 vs 1, ausência de erros de
  console e ausência de overflow horizontal em 390 px; Axe WCAG A/AA não
  encontrou violações nas três direções.

### 2026-08-20 — Personalizado volta ao formulário

- Decisão: Roteiro, Frase e Disco foram rejeitados porque adicionavam uma
  mecânica de configuração para o jogador aprender. O novo preview recupera a
  leitura direta de formulário sem voltar ao aspecto de painel administrativo.
- Estrutura: uma ficha clara e contínua organiza Base, Ritmo e Pistas em linhas
  previsíveis. Cada valor permanece visível e editável na mesma tela; o resumo
  e o CTA encerram a ficha. Disputa, formato e personagens só aparecem em
  1 vs 1.
- Visual e movimento: fundo calcário, papel claro, verde apenas como acento e
  controles segmentados compactos. Não há entrada ou animação ambiente; somente
  cor, foco e pressão respondem às escolhas. No telefone, os dois jogadores
  ficam lado a lado para reduzir a rolagem.
- Limpeza: as implementações e o CSS dos três conceitos rejeitados saíram do
  protótipo. URLs antigas de Personalizado convergem para Formulário; o seletor
  dev oferece uma única opção para esse setup. A Mesa da Competição não mudou.
- Escopo: `SetupPrototype.tsx`, seu CSS module e este guia. Os setups oficiais,
  game-core, conteúdo, áudio, Quiz, Resultado e jornada do Pablo permanecem
  intactos; o preview continua condicionado a `import.meta.env.DEV`.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  45 arquivos / 245 testes Vitest. Chromium confirmou atualização do resumo,
  CTA real, ausência de erros e de overflow em 320, 390 e 1440 px. Axe WCAG
  A/AA não encontrou violações no estado 1 vs 1.

### 2026-08-20 — Feedback contextual de Fetimons e segredos

- Mecânica: a fila global de notificações e seu botão de fechar foram
  removidos. Uma descoberta nova gera um comprovante sobre a fotografia por
  4 s; repetição recebe uma confirmação discreta por 1,6 s no ponto da coleta.
- Contexto: quando o Fetimon oferece uma dica, nome, progresso e eventual
  segredo entram na própria folha de dica. Segredos liberados pela fala rara
  aparecem abaixo da fala. O jogador recebe uma resposta por ação, no lugar de
  avisos concorrentes empilhados sobre a partida.
- Movimento e acesso: entrada funcional de 180 ms e 6 px, sem escala, salto ou
  confete. `prefers-reduced-motion` remove o deslocamento sem encurtar o tempo
  de leitura. Os avisos usam `role=status`, não recebem foco e nunca interceptam
  o clique ou teclado da fotografia.
- Responsivo: o visualizador ampliado reserva uma camada própria para o
  comprovante, independente da transformação da imagem. Playwright confirmou o
  feedback inteiro dentro do viewport em desktop baixo e telefone.
- Escopo: `App`, `Quiz`, `ClueScene`, `ImageViewer`, `FetimonOverlay`, o novo
  `FetimonFeedback`, tipos de descoberta e testes. Core, conteúdo, pontuação,
  coleção persistida, Resultado e jornada do Pablo não mudaram.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  45 arquivos / 245 testes Vitest; 6 E2E de Coleção aprovados e 24 pulados por
  aplicabilidade entre os projetos, cobrindo desktop baixo e mobile.

### 2026-08-21 — Coleção-passaporte e Créditos editoriais

- Coleção: o Passaporte MG passa a ser o primeiro e principal capítulo. Um
  resumo curto abre a tela; só cidades descobertas aparecem como carimbos na
  vitrine. As 50 cidades formam abaixo uma trilha 10 × 5 sem spoiler e sem
  controles bloqueados. Fetimons e o arquivo conjunto de conquistas e segredos
  vêm depois. O estado vazio mantém um único CTA perto do hero.
- Créditos: equipe e ferramentas são blocos tipográficos alternados, guiados
  por espaço e fundos tonais em vez de uma grade de linhas. Autoria e licenças
  ocupam uma seção editorial contínua; divisórias ficam restritas aos registros
  técnicos depois que o disclosure é aberto. O cabeçalho combina monograma,
  wordmark e Voltar, sem shell duplicado.
- Movimento: o progresso do Passaporte é reto e estático; a Coleção não tem
  animação de entrada. Créditos usam apenas fade de 160 ms e revelação funcional
  de 140 ms na lista de fontes. `prefers-reduced-motion` remove ambas.
- Responsivo e acesso: a trilha mantém 10 posições por linha inclusive em 320
  px; a vitrine usa 4/3/2 colunas e somente Fetimons mantêm faixa horizontal no
  telefone. Não existem 49 alvos bloqueados no teclado. O piso global de 320 px,
  o Caderno, compartilhamento, restauração de foco e os 100 registros de licença
  preservam os contratos; texto a 200% não cria overflow horizontal.
- Arquivos: `Collection*`, `Credits*`, `ScreenShell.tsx`, `App.module.css`,
  `global.css`, testes unitários/E2E e este guia. Core, conteúdo, áudio,
  persistência, Resultado e jornada do Pablo não mudaram.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  45 arquivos / 246 testes Vitest. Playwright confirmou 320/360 px, texto a
  200%, acessibilidade WCAG A/AA, marca, orçamento de movimento e redução de
  movimento em desktop baixo e telefone.

### 2026-08-21 — Coleção recupera presença e Créditos vira agradecimento

- Coleção: a composição recupera a linguagem anterior de peças com presença:
  corte firme no hero, CTA mata e cartões grandes somente para Fetimons já
  encontrados. Quando nenhum foi encontrado, uma única mensagem substitui a
  antiga grade de três cartões vazios. O Passaporte continua primeiro e o
  Índice da rota permanece reto, estático e não interativo; somente posições
  descobertas são desenhadas.
- Créditos: os fundos tonais abstratos deram lugar a três momentos legíveis.
  A equipe aparece numa cena ocre com o mascote, ferramentas ficam numa lista
  aberta e as fotografias encerram a página numa faixa mata. A lista de fontes
  continua recolhida e preserva integralmente os 100 registros quando aberta.
- Movimento: nenhuma animação nova foi adicionada. Coleção continua estática;
  Créditos mantêm somente fade de 160 ms e disclosure de 140 ms, ambos
  desativados por `prefers-reduced-motion`.
- Responsivo e acesso: o Índice não reserva espaço para cidades bloqueadas; Fetimons
  encontrados usam uma faixa horizontal no telefone, enquanto o estado `0/3`
  ocupa a largura disponível sem rolagem. O mascote decorativo não entra na
  árvore acessível. Caderno, foco, contato e atribuições preservam os contratos.

### 2026-08-21 — Coleção sem cartões-fantasma

- Problema reproduzido: a URL `?screen=collection` ainda mostrava três cartões
  de Fetimons desconhecidos mesmo com `0/3`; o Vite em `5173` também havia
  mantido a transformação antiga do componente até ser reiniciado.
- Correção: a vitrine agora deriva apenas os Fetimons presentes em `foundIds`.
  Em `0/3`, ela mostra uma única mensagem editorial e não cria placeholders,
  nomes ocultos ou cartões focáveis. O Índice da rota também omite cidades
  ainda desconhecidas.
- Regressão e acesso: testes unitários cobrem coleção vazia e parcialmente
  descoberta; E2E passa a exigir zero cartões bloqueados. Em 360 px não há
  overflow e o índice vazio ocupa somente uma linha editorial.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  45 arquivos / 246 testes Vitest. Nos E2E direcionados, 10 casos aplicáveis
  passaram e 20 foram pulados pela matriz de projetos. A verificação direta em
  `5173` confirmou zero placeholders de Fetimon depois do reinício do Vite.

### 2026-08-21 — Coleção retoma a linguagem da árvore principal

- Referência correta: “versão antiga” significa a Coleção existente na árvore
  principal `/Users/would/Documents/MinasGuess`, não uma revisão anterior desta
  worktree. A adaptação foi visual e localizada; mudanças não relacionadas da
  árvore principal não foram copiadas.
- Composição: voltam o hero simples e a sequência editorial Segredos →
  Conquistas → Fetimons → Cidades descobertas. Cada família recupera título,
  contador e escala compacta próprios. O CTA vazio volta a encerrar a página.
- Limites preservados: a antiga parede de 50 carimbos bloqueados não retorna.
  Cidades conquistadas formam a vitrine e o Índice da rota continua reto,
  estático, não interativo e com dez colunas. Fetimons desconhecidos também não
  viram cartões; `0/3` usa uma única peça vazia na linguagem tracejada antiga.
- Movimento e acesso: não foi recuperada a animação de entrada da referência.
  Ordem visual e ordem do DOM coincidem; detalhes ocultos continuam recolhidos,
  o Caderno mantém restauração de foco e 320/360 px não criam overflow.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  45 arquivos / 246 testes Vitest. Playwright aprovou 31 casos de Coleção,
  mobile e WCAG A/AA; 26 casos foram pulados apenas por aplicabilidade entre os
  três projetos. A inspeção direta confirmou a ordem dos quatro capítulos,
  zero cartões bloqueados de Fetimon e o Índice com dez colunas.

### 2026-08-21 — Índice da rota mostra somente descobertas

- Correção de linguagem: cidades ainda desconhecidas não geram círculos,
  números, itens acessíveis nem espaços reservados no Índice da rota. O índice
  contém exclusivamente as marcas douradas das cidades descobertas.
- Estado vazio: sem cidades descobertas, os 50 lugares deixam de ser sugeridos
  visualmente; uma única frase curta explica quando a primeira marca aparecerá.
- Contratos preservados: a vitrine de carimbos continua abrindo o Caderno e o
  número de cada marca descoberta continua sendo sua posição real no catálogo.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  45 arquivos / 246 testes Vitest. Playwright aprovou 10 regressões de Coleção
  e movimento, 3 verificações WCAG A/AA e o cenário mobile vazio; a inspeção
  direta confirmou um marcador para uma descoberta, zero marcadores
  desconhecidos e zero overflow horizontal.

### 2026-08-21 — Índice da rota recupera os cartões bloqueados

- Correção de entendimento: a intenção não era remover as cidades desconhecidas,
  mas evitar que elas virassem círculos menores que as descobertas. O índice
  volta a conter as 50 posições como cartões de uma única anatomia visual. Esta
  decisão substitui a entrada imediatamente anterior.
- Estados: cartões descobertos usam mata, selo da cidade, nome e “Abrir
  caderno”. Cartões bloqueados mantêm as mesmas dimensões e regiões, mas usam
  creme tracejado, selo `MG`, nome anônimo e “Continue explorando”.
- Responsivo: desktop usa seis colunas; a composição intermediária usa três; no
  telefone, os cartões formam uma faixa horizontal de três linhas. O progresso
  continua reto, estático e sem animação de entrada.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  45 arquivos / 246 testes Vitest. Playwright aprovou 10 regressões de Coleção
  e movimento, 3 verificações WCAG A/AA e o cenário mobile com 50 cartões em
  três linhas, rolagem interna e zero overflow da página.

### 2026-08-21 — Coleção hierárquica e Créditos em caderno de produção

- Coleção: Segredos e Conquistas passam a formar uma única folha editorial em
  duas colunas no desktop e uma coluna no telefone. Seus contadores ficam
  subordinados aos títulos; Fetimons e Passaporte preservam a escala principal.
  Cantos e sombras foram moderados sem alterar a anatomia dos 50 cartões.
- Créditos: a antiga combinação de cena tonal, lista solta e faixa mata foi
  substituída por um único caderno de produção. Equipe, mascote estático do
  café e notas de bastidor formam a abertura; as fotografias ficam em um
  apêndice na mesma peça, com os 100 registros técnicos recolhidos.
- Movimento e acesso: Coleção continua sem entrada animada. Créditos mantêm
  somente fade de 160 ms e revelação funcional de 140 ms; movimento reduzido
  remove ambos. A ordem do DOM acompanha a leitura, o mascote é decorativo e
  320/360 px com texto a 200% não produzem overflow horizontal.
- Escopo: somente `Collection*`, `Credits*`, regressões mobile e este guia.
  Persistência, conteúdo, áudio, Caderno, Resultado e jornada do Pablo não
  mudaram.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  45 arquivos / 247 testes Vitest. Playwright aprovou 27 casos aplicáveis de
  Coleção, Créditos, mobile, acessibilidade e movimento; 17 foram pulados pela
  matriz de projetos. Houve inspeção visual em desktop e telefone.

### 2026-08-21 — Coleção e Créditos restaurados do Worker

- Decisão: as iterações visuais recentes de Coleção e Créditos foram rejeitadas.
  A fonte de verdade voltou a ser a versão publicada em
  `minasguess-web.lucasfaria947.workers.dev`, correspondente ao snapshot de
  `origin/main` para esses componentes.
- Coleção: retornam as quatro seções independentes, os cartões de todos os
  Segredos, Conquistas e Fetimons e a grade completa de 50 carimbos. Estados
  bloqueados continuam anônimos e preservam a mesma anatomia do catálogo
  publicado; somente uma cidade descoberta abre o Caderno.
- Créditos: retorna o colofão em duas colunas, sem mascote e sem caderno de
  produção. O cabeçalho global com monograma/wordmark também foi recuperado,
  seguido de equipe, ferramentas, resumo das imagens, disclosure das 100 fontes
  e contato.
- Escopo: `Collection*`, `Credits*`, o cabeçalho condicional de
  `ScreenShell`/`App.module.css`, a passagem de `onHome` em `App` e regressões
  diretamente ligadas às duas telas. Feedback contextual, Home, Modos, Quiz,
  Resultado, persistência e jornada do Pablo não mudaram.
- Manutenção do gate: `cross-browser.spec.ts` passou a verificar somente a foto
  ativa da pilha da Home. O teste ainda assumia uma única imagem no DOM e falhava
  por strict mode desde que a pilha passou a manter quatro; não houve mudança de
  comportamento da Home.
- Esta entrada substitui, no estado vigente, as propostas de Coleção/Créditos
  registradas anteriormente em 2026-08-21; elas permanecem no histórico apenas
  como tentativas revertidas.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  45 arquivos / 245 testes Vitest. A matriz Playwright completa aprovou 203
  casos e pulou 84 apenas por aplicabilidade entre projetos. Capturas locais de
  Coleção e Créditos em 1440 × 1000 ficaram pixel a pixel idênticas às capturas
  do Worker publicado.

### 2026-08-21 — Três boards de Resultado para comparação

- Objetivo: estudar uma hierarquia mais calma depois da jornada, deixando
  veredito, pontuação, ações e percurso antes de resumo, carimbo e ranking. Os
  protótipos são acessados por
  `?screen=result&prototype=board&variant=placar|caderno|passaporte` e o seletor
  preserva a variante e o estado na URL.
- Direções: Placar de estrada usa hero e trilho horizontal; Caderno de viagem
  divide veredito e percurso em uma abertura de duas páginas; Passaporte final
  transforma a pontuação em selo e o percurso em registro de duas colunas.
  Todas usam os dados, links, replay, Coleção e compartilhamento spoiler-free
  reais, sem persistir a prévia.
- Movimento: vitória recebe um único estouro local de 16 peças, encerrado em
  até 1,7 s; derrota/timeout recebem somente uma acomodação breve da pontuação.
  Não há cascata ou movimento ambiente, e `prefers-reduced-motion` remove o
  gesto expressivo.
- Limite explícito: `PostMatchJourney*`, `post-match-journey-*` e
  `public/result-journey/` não foram tocados. A jornada do Pablo e o Resultado
  oficial permanecem iguais; `import.meta.env.DEV` elimina protótipos e seletor
  do build de produção.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  46 arquivos / 251 testes Vitest. Os 25 cenários novos de Playwright passaram
  em desktop, desktop baixo, ultrawide, tablet e telefone. Na matriz completa,
  227 casos passaram e 84 foram pulados por aplicabilidade; o único flake foi o
  duplo toque preexistente do ImageViewer em tablet, que passou imediatamente
  quando repetido isoladamente.

### 2026-08-21 — Caderno de viagem mais editorial

- Direção: Caderno permanece como protótipo dev-only, mas deixa de imitar uma
  folha elevada. Veredito e percurso formam uma abertura única sobre o fundo da
  tela; uma dobra discreta é a única divisão estrutural no desktop.
- Hierarquia: pontuação, CTA principal e ações secundárias ficam subordinados
  ao veredito. A rota perde caixas preenchidas e destaca a rodada ativa apenas
  no nome e no marcador. O detalhe abre dentro da própria linha, sem repetir a
  cidade num bloco separado. Métricas, carimbo e ranking formam um rodapé
  compacto depois do percurso.
- Responsivo: no telefone a leitura segue resultado → ações → rota → resumo →
  ranking. O seletor técnico nasce recolhido como “Comparar” ao lado do logo e
  só ocupa a faixa inferior quando aberto; não encobre mais o percurso. A página
  não cria overflow horizontal nos cinco viewports cobertos pelo Playwright.
- Movimento e limite: Caderno reduz o estouro existente de 16 para 10 peças e o
  concentra junto da pontuação; nenhuma nova animação foi adicionada.
  `prefers-reduced-motion` remove o gesto. `PostMatchJourney*`,
  `post-match-journey-*`, `public/result-journey/` e o Resultado oficial não
  foram tocados.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  46 arquivos / 252 testes Vitest. Os 25 cenários de Resultado passaram em
  desktop, desktop baixo, ultrawide, tablet e telefone. O build de produção
  continua sem código do protótipo.

### 2026-08-21 — Caderno com hero, rota e detalhes recolhidos

- Hierarquia: o Caderno dev-only deixa de dividir veredito e rota na mesma
  abertura. O hero concentra veredito, mascote, placar e somente “Jogar
  novamente”; a rota vem imediatamente depois, em duas colunas no desktop e
  uma no telefone. O detalhe da cidade selecionada permanece na própria linha.
- Redução de ruído: métricas, carimbo e ranking passam para um único disclosure
  “Detalhes da partida”, fechado inicialmente e sem disclosures internos.
  Compartilhar, Coleção e Início viram ações secundárias no rodapé.
- Movimento: hero e rota entram como duas unidades breves. Vitórias do Caderno
  recebem uma única explosão de 48 peças ancorada ao placar; delays e durações
  terminam em no máximo 1,8 s. Derrota e timeout não recebem confete, não há
  cascata das cidades ou movimento ambiente e `prefers-reduced-motion` remove
  as entradas e partículas.
- Limites: Placar, Passaporte, Resultado oficial, `PostMatchJourney*`,
  `post-match-journey-*` e `public/result-journey/` não mudaram. A animação e os
  assets do Pablo permanecem intactos. O build de produção continua sem o
  protótipo.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  46 arquivos / 254 testes Vitest. A matriz dedicada de Resultado aprovou 35
  cenários em desktop, desktop baixo, ultrawide, tablet e telefone. Vitória,
  resultado misto, timeout, detalhes abertos e o frame da explosão foram
  inspecionados visualmente.

### 2026-08-21 — Caderno restaurado e confete de tela inteira

- Decisão: a organização em hero, rota separada e disclosure de detalhes foi
  rejeitada. O Caderno dev-only volta à abertura editorial anterior, com
  veredito, pontuação e todas as ações à esquerda; percurso interativo à direita;
  métricas, carimbo e ranking no rodapé compacto. No telefone, a ordem continua
  resultado → ações → rota → resumo → ranking.
- Movimento: a explosão ancorada ao placar foi substituída por uma única queda
  de 48 partículas distribuídas por mais de 80% da largura do viewport. O ciclo
  termina em até 2,3 s, não se repete e preserva o conteúdo legível. Derrota e
  timeout continuam sem confete; `prefers-reduced-motion` remove a celebração.
- Limites: Placar, Passaporte, Resultado oficial, `PostMatchJourney*`,
  `post-match-journey-*` e `public/result-journey/` não mudaram. A animação e os
  assets do Pablo permanecem intactos; o build de produção continua sem o
  protótipo.
- Validação: conteúdo 50/100 e 600 variantes; 8 áudios; build/typecheck, lint e
  46 arquivos / 254 testes Vitest. A matriz dedicada aprovou 35 cenários em
  desktop, desktop baixo, ultrawide, tablet e telefone. A abertura restaurada e
  um frame intermediário do confete foram inspecionados visualmente em desktop
  e telefone.
