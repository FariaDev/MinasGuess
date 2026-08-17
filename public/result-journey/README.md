# Assets da jornada de resultado

Recorte do **Pablo**. Outro agente não enxuga, não redesenha e não troca estes
arquivos por iniciativa própria.

Código: `src/screens/PostMatchJourney.tsx`, `PostMatchJourneyDecorations.tsx`,
`post-match-journey-*.ts`. A jornada roda só em partida solo (Clássico,
Desafio, Personalizado). Competição e o preview `?screen=result` pulam.
Duração atual ~22–27 s se ninguém pular. Voltar da Coleção **não** pode
reiniciar a animação (`resultBoardShown` em `App.tsx`).

Estes cinco PNGs chegaram no snapshot externo
`MinasGuess-main-20260810T011557Z-1-001.zip` recebido do colaborador do
projeto. O ZIP não contém arquivo-fonte, autoria, licença ou metadados de
proveniência para as quatro poses do mascote e para o mapa.

Antes de um cutover com domínio próprio, Lucas deve guardar uma confirmação
do colaborador de que os arquivos são originais ou derivados autorizados do
mascote do MinasGuess e de que o mapa pode ser usado no jogo. A proveniência
permanece um item explícito do `RELEASE_CHECKLIST.md`.

Os PNGs são referenciados diretamente por `PostMatchJourney.tsx` e
`PostMatchJourney.module.css`; não pertencem aos diretórios gerados de conteúdo
ou áudio.
