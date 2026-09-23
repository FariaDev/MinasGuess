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
permanece um item explícito do `RELEASE_CHECKLIST.md` e da issue #19.

### Arquivos a confirmar

Confirmação escrita pendente (autoria ou autorização + uso e distribuição no
jogo). Os sha256 abaixo identificam exatamente os arquivos recebidos:

| Arquivo | Papel | sha256 |
| --- | --- | --- |
| `characters/mascot-compass-standing.png` | pose do mascote na jornada | `120900ed4b139ae4ffb0cff6d73e0852329a54ace7f802de87f749bad8ea9ab3` |
| `characters/mascot-compass-kneeling.png` | pose do mascote na jornada | `f61cd2aedafe996771e0abf8995476aa576f5297096f4e976c331c63ed3a9ba7` |
| `characters/mascot-jumping.png` | pose do mascote na jornada | `e286d23df265c7076f317fb6135a5542ccf9d7a28ff68c9aa773b428545d5202` |
| `characters/mascot-thumbs-up.png` | pose do mascote na jornada | `c9414980827a2049ed9a80ccb143cf95c322fae1a7242cdccc82d7e792499e52` |
| `mapa-sul-minas.png` | mapa do percurso (1672×941) | `635e50a7188a5cb01489af07375b47f9b4dc7bf8b7b39cd8c6aacd6e4aa7821a` |

Responder a confirmação com: autoria ou autorização, data, licença (ou termo de
uso), origem de cada arquivo e o crédito que deve aparecer na tela de Créditos.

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
