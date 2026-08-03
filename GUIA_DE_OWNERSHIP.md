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
    F["App.tsx<br/>orquestração e efeitos"]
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
| Orquestração | Conectar telas, núcleo, timer, áudio, URL e efeitos | `src/app/App.tsx` |
| Sessão | Oferecer operações convenientes sobre o núcleo | `src/app/session.ts` |
| Núcleo | Manter estado interno e despachar ao reducer | `src/game-core/api.ts` |
| Regras | Calcular transições, resposta, tempo e fim | `src/game-core/reducer.ts`, `rules.ts` |
| Tipos | Definir estados, eventos e resultados possíveis | `src/game-core/types.ts` |
| Seleção | Sortear seis cidades distintas | `src/game-core/selection.ts` |
| Interface | Renderizar Home, modos, instruções, quiz, resultado e Coleção | `src/screens/*.tsx` |
| Colecionáveis | Definir Fetimons e suas colocações sem alterar as fotografias | `src/collectibles/catalog.ts`, `public/collectibles/` |
| Conteúdo | Validar e resolver cidades, imagens e atribuições | `src/content/` |
| Persistência | Ler e escrever ranking, carimbos e Fetimons no navegador | `src/persistence/` |
| Áudio | Desbloquear e tocar efeitos sonoros | `src/audio/` |
| Finalização | Gravar ranking/carimbo e selecionar áudio final | `src/app/commands/finish-match.ts` |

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

- encontra a cidade atual;
- valida o índice escolhido;
- compara com `correctOptionIndex`;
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
-> open-mode-selection
mode-selection
-> select-mode
instructions
-> start
active-round
-> answer ou timeout da rodada
answered-feedback
-> continue
active-round da próxima cidade
-> finish na sexta rodada
result-completed
```

Se o tempo total do Desafio chegar a zero, a fase vira `result-timeout`.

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
- `src/screens/ModeSelection.tsx`
- `src/screens/Instructions.tsx`
- `src/screens/Quiz.tsx`
- `src/screens/Result.tsx`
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

- Home e Coleção usam faixas horizontais com CSS nativo para reduzir a altura
  sem remover itens;
- Quiz usa rolagem vertical do documento, cabeçalho sticky e fotografia com
  altura visual mínima de `18rem`;
- Resultado mantém ações, resumo e Passaporte abertos, mas recolhe percurso e
  ranking somente por CSS no telefone; os conteúdos continuam no DOM e abertos
  no desktop;
- Modos e instruções preservam a composição sem rolagem quando cabe e liberam
  rolagem vertical abaixo de `40rem` de altura;
- `App.module.css` é responsável pelo shell, safe areas independentes à
  esquerda e à direita e pela diferença entre altura fixa no desktop e altura
  automática no Quiz mobile.

O visualizador de imagem continua sendo modal e restaura o foco no botão que o
abriu. Enquanto o `<dialog>` está ativo, `ImageViewer.tsx` bloqueia a rolagem do
documento; fora dele, o Quiz mobile deixa a página rolar normalmente.

O Caderno da Cidade acrescenta uma segunda origem para esse mesmo visualizador.
`Collection.tsx` mantém apenas o ID da cidade selecionada e abre
`CityNotebook.tsx` para carimbos já conquistados. O Caderno usa `<dialog>`
nativo, mostra curiosidade, duas fotografias e atribuições, e permanece aberto
por baixo do `ImageViewer`; por isso, Escape fecha primeiro a fotografia e
somente uma nova ação fecha o Caderno. Cada fechamento devolve o foco ao botão
que abriu a camada correspondente. Em telefones, o Caderno ocupa quase toda a
tela, rola internamente e remove temporariamente a largura mínima do documento
para continuar legível com texto ampliado.

Nos carimbos do Passaporte MG, o nome da cidade descoberta é o texto
protagonista do cartão. O índice numérico e o selo ficam no topo como
metadados; o subtítulo distingue “Carimbo conquistado” de “Continue explorando”.
Cidades bloqueadas continuam sem revelar o nome e mantêm o selo genérico `MG`.
Cidades descobertas usam um selo com as iniciais da cidade (partículas como
“do/da/de” omitidas via `passport-seal.ts`). Cor, rotação e borda são iguais
para todas; só as letras mudam, para nenhuma cidade parecer “mais especial”. A grade CSS usa áreas explícitas
(`stampIndex`, `stampSeal`, `stampName`, `stampMeta`) em todos os breakpoints
para o nome não sumir no desktop de seis colunas.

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

- `source/files/classic_rounds.json`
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

Não edite os derivados manualmente. Altere a fonte correta e regenere.

### Persistência

- `src/persistence/storage.ts`: interface segura sobre `localStorage`;
- `src/persistence/ranking.ts`: ranking por modo;
- `src/persistence/travel-stamp.ts`: cidades descobertas, usando
  `minasguess_travel_progress_v1`;
- `src/persistence/fetimon-collection.ts`: Fetimons encontrados, usando
  `minasguess_fetimon_collection_v1`;
- `src/app/commands/finish-match.ts`: aciona a persistência no final.

Não existe backend, login ou banco remoto. Os dados ficam no navegador atual.
Limpar o armazenamento do navegador remove ranking e progresso. A descoberta de
um Fetimon continua válida na sessão mesmo se o `localStorage` falhar, mas pode
ser perdida ao recarregar.

O Passaporte e a Coleção FETIN são conceitos diferentes na persistência. Uma
cidade correta inédita continua sendo o próprio carimbo do Passaporte; não há
um segundo registro de “selo”.

O Caderno não cria persistência nova. `src/content/city-notebook.ts` combina,
em memória, o manifesto e o pacote de atribuições para a cidade escolhida. O
objeto resultante contém somente `id`, nome, curiosidade, duas mídias ordenadas
e créditos; perguntas, alternativas e dicas não atravessam essa fronteira.
Carimbos bloqueados continuam no DOM e focalizáveis com `aria-disabled`, mas
não executam abertura nem recebem o conteúdo editorial de outra cidade.

### Compartilhamento do Resultado

`src/screens/result-share.ts` possui a regra pura que transforma `GameResult`
em um placar de texto sem spoilers. O histórico usa quadrados verdes, vermelhos
e brancos; não inclui nomes, alternativas, ranking, data ou dados do aparelho.
A URL é sempre a Home pública formada por `window.location.origin` e
`import.meta.env.BASE_URL`, sem query nem hash.

`Result.tsx` entrega esse payload em três níveis, sempre nesta ordem:

```text
navigator.share
-> navigator.clipboard.writeText
-> textarea somente leitura para seleção manual
```

`AbortError` representa cancelamento voluntário e encerra silenciosamente o
fluxo. Outras falhas tentam o próximo nível. Esse estado é temporário e não
altera replay, retorno à Home, ranking, carimbo ou qualquer regra da partida.

### Áudio

- `src/audio/manifest.ts` relaciona cada cue semântico aos oito efeitos
  derivados publicados em `public/audio/`;
- `src/audio/browser-adapter.ts` desbloqueia o áudio após interação, impede o
  mesmo `cueId` de tocar duas vezes e reproduz o arquivo correspondente;
- `src/app/App.tsx` emite cues de navegação, seleção, transição, resposta e
  timeout de rodada. Cada chamada causada por uma interação recebe um sufixo
  de ocorrência único, para que uma revanche possa tocar novamente a mesma
  ação sem perder a proteção contra duplicação do adapter;
- `src/app/commands/finish-match.ts` escolhe o efeito final: suspense para
  timeout, trombone de derrota para zero a dois acertos e aplauso da plateia
  para três a seis acertos;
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
-> browser-adapter consulta CUE_MAP
-> navegador reproduz o MP3
```

`finishMatch` usa o identificador `result:<resultId>` ao pedir a reprodução.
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
- `app/commands/finish-match.test.ts`: ranking, carimbo, áudio e idempotência;
- `content/content.test.ts`: contrato de 30 cidades, 60 imagens e atribuições;
- `content/city-notebook.test.ts`: cidade, duas imagens em ordem, créditos,
  ausência de spoilers e erros de vínculo editorial;
- `persistence/persistence.test.ts`: dados antigos, inválidos, ordenação e
  falhas de storage;
- `persistence/fetimon-collection.test.ts`: normalização, deduplicação,
  indisponibilidade de storage e persistência entre instâncias;
- `design-system/CollectionNotice.test.tsx`: mensagens de carimbo e pausa do
  aviso durante interação;
- `audio/browser-adapter.test.ts`: desbloqueio, mapeamento e deduplicação;
- `screens/Credits.test.tsx`: crédito da equipe;
- `screens/result-share.test.ts`: texto de Clássico e Desafio, timeout, URL e
  cadeia Web Share, clipboard, cancelamento e seleção manual;
- `screens/Result.test.tsx`: efeitos finais, painéis mobile, compartilhamento e
  callbacks preservados;
- `screens/Collection.test.tsx`: cartões, bloqueio sem revelação, Caderno,
  visualizador aninhado e restauração de foco;
- `test/architecture.test.ts`: presença de camadas e uma proteção estrutural
  básica.

Limitação conhecida: o teste de arquitetura é superficial. Gates verdes não
garantem automaticamente boa arquitetura.

### Testes E2E com Playwright

```bash
npm run test:e2e
```

Eles abrem a aplicação em um navegador e interagem como uma pessoa:

- `classic.spec.ts`: seis rodadas, resultado, replay e Home;
- `challenge.spec.ts`: fluxo do Desafio e timeouts;
- `all-cities-content.spec.ts`: todas as 30 cidades e seus conteúdos;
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
  tick: intervalo em `active-round` + feedback; sem one-shot deadline
  redundante); rotas de review `?screen=quiz|result` não gravam ranking/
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

### 2026-08-03 — Higiene do GitHub (README, issues, beta)

- Comportamento: nenhuma mudança de regras do jogo. README reescrito com
  produto atual (Coleção, deploy Worker, 30 cidades), homepage do repositório
  apontando para `https://minasguess-web.lucasfaria947.workers.dev`, labels e
  milestones **Beta amigos** / **Pós-beta**, issues do backlog residual da
  auditoria beta, templates de issue/PR. Brand README alinhado ao wordmark
  estável; `RELEASE_CHECKLIST` anota o preview workers.dev.
- Arquivos: `README.md`, `RELEASE_CHECKLIST.md`, `public/brand/README.md`,
  `.github/ISSUE_TEMPLATE/*`, `.github/pull_request_template.md`, este guia;
  metadados/issues só no GitHub.
- Validação: `gh repo view` (homepage/topics), `gh issue list`, dry-run
  `wrangler deploy --config dist/server/wrangler.json`.
- Riscos ou limites: playtest humano e domínio customizado ainda abertos nas
  issues; `advisor-plans/` continua local/untracked.
