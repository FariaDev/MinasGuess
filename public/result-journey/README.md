# Assets da jornada de resultado

Recorte do **Pablo**. Outro agente não enxuga, não redesenha e não troca estes
arquivos por iniciativa própria.

Código: `src/screens/PostMatchJourney.tsx`, `PostMatchJourneyPost.tsx`,
`PostMatchJourneyDecorations.tsx`, `PostMatchJourneyPosts.part.css`,
`PostMatchJourneyStage.part.css` e `post-match-journey-*.ts`. A jornada roda só em partida solo (Clássico,
Desafio, Personalizado). Competição e o preview `?screen=result` pulam.
Cada post focalizado espera toque/clique ou Enter antes de seguir. Durante a
saída, o desenho da corda e a chegada, outro toque acelera suavemente o trecho
atual de 1× para 2×; a rota e o zoom continuam contínuos. A instrução inferior
mantém o mesmo texto, pulsa discretamente depois de 1,5 s de foco parado e
termina o desinchar antes de repousar após o toque. No último post, outro toque
também acelera progressivamente a rolagem da lista de cidades. Como a leitura
fica sob controle do jogador, não existe duração total fixa. Voltar da Coleção
**não** pode reiniciar a animação (`resultBoardShown` em `App.tsx`).

As quatro poses do mascote chegaram no snapshot externo
`MinasGuess-main-20260810T011557Z-1-001.zip` recebido do colaborador do
projeto. O mapa atual foi fornecido diretamente por Pablo em 2026-08-25. Não
há arquivo-fonte, autoria, licença ou metadados de proveniência registrados
para esses cinco PNGs.

Antes de um cutover com domínio próprio, Lucas deve guardar uma confirmação
do colaborador de que os arquivos são originais ou derivados autorizados do
mascote do MinasGuess e de que o mapa pode ser usado no jogo. A proveniência
permanece um item explícito do `RELEASE_CHECKLIST.md`.

Os PNGs originais permanecem como fallback e registro do material recebido.
Derivados WebP das quatro poses e derivados AVIF/WebP do mapa foram produzidos
localmente com `sharp`, sem recorte nem alteração editorial, para reduzir o
download da jornada. O AVIF do mapa usa qualidade 35 e teto de 95 kB para o
pacote offline restrito caber em 2 MB no pior conjunto de cidades; o PNG
original e as dimensões 1672×941 permanecem. O runtime monta a apresentação do post atual e prepara o
próximo sem antecipar toda a sequência. O manifesto SHA de
`assets/runtime-assets.manifest.json` protege fonte, opções de geração e saída;
`npm run journey:runtime:check` acusa qualquer divergência. Esses arquivos não
pertencem aos diretórios gerados de conteúdo ou áudio.
