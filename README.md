# MinasGuess

Jogo turístico e educativo sobre o Sul de Minas: observe fotografias, use
pistas, reconheça cidades e transforme cada resposta em uma próxima parada.
Esta é a **aplicação React oficial** e a única implementação ativa do
MinasGuess.

A versão Construct 3 foi congelada no repositório privado
`FariaDev/MinasGuess-Construct-Archive` e não participa do build, testes ou
pipeline editorial deste projeto.

## Jogar

- **Preview público (Worker Cloudflare):**  
  [https://minasguess-web.lucasfaria947.workers.dev](https://minasguess-web.lucasfaria947.workers.dev)
- Progresso (ranking, Passaporte, Fetimons, conquistas e segredos) fica só no
  **localStorage** do navegador. Não há contas, backend nem ranking global.

## O que o jogo faz

### Fluxo

```text
Home (fotos + 5 rotas) → Modos (bússola + ficha) → Descubra a cidade
                                                    ↓ a cada resposta
                                            Transição turística
                                                    ↓ após 6 paradas
                                      Jornada do Pablo (solo) → Resultado
                       ↘ Coleção (Passaporte, Minha rota, Fetimons e Caderno)
```

Não há tela de Instruções. A Home não lista os quatro modos: a abertura é a
pilha de quatro pistas fotográficas. Abaixo do hero, cinco rotas temáticas
aparecem em fotografias; escolher uma leva
esse caminho para o setup. Na seleção, a rosa dos ventos ocupa o disco tátil de
quatro tabs; a ficha lateral apresenta as regras e o CTA correspondente sem mudar
de lugar.

Depois de cada resposta, a cidade revelada abre uma passagem turística com o
motivo da visita, intenção de viagem, planejamento oficial e progresso da rota.
Ela só avança por ação explícita. As experiências detalhadas ficam no Caderno,
evitando transformar a resposta em outro questionário.

Nas partidas solo, a jornada pós-partida é interativa: cada post espera
clique, toque ou teclado para avançar, uma nova ação durante o percurso acelera
câmera e corda sem teleporte, e `Pular animação` abre diretamente o Resultado
Carimbo. Competição e previews explícitos continuam sem essa etapa.

### Modos

| Modo | Resumo |
| --- | --- |
| **Clássico** | 6 cidades, 2 fotos, até 2 dicas, 30 s por rodada |
| **Desafio** | 6 cidades, 1 foto, sem dicas, 15 s por rodada + 90 s totais |
| **Competição** | 1 vs 1 no mesmo aparelho; partida única ou melhor de 3/5/7; regras de Clássico ou Desafio |
| **Personalizado** | Solo ou 1 vs 1 com rodadas, tempo, dicas e fotos configuráveis |

### Resultado e coleção local

- Ranking local **separado por modo** (partidas solo padrão), histórico das
  paradas, carimbo de viagem, replay e retorno à Home.
- **Coleção:** Passaporte (carimbos por cidade), **Fetimons** escondidos em
  fotos do Clássico, conquistas cosméticas, segredos e **falas raras** da
  estrada.
- **Caderno da Cidade** nas paradas descobertas (curiosidade, duas fotos,
  créditos e **Compartilhar carimbo** com o nome dessa cidade).
- No Resultado, todas as seis cidades podem abrir o Caderno. Erros e rodadas
  sem resposta aparecem como **Anotação de passagem**, com informação turística,
  mas não concedem carimbo nem compartilhamento.
- **Seus dados** na Coleção: exportar/importar um `.json` com todo o progresso
  local (backup manual, sem contas); depois de cinco partidas desde a última
  cópia bem-sucedida, a Coleção recomenda um novo backup.
  Antes de restaurar, o jogo valida a cópia (até 5 MiB) e mostra a data,
  partidas e cidades descobertas. A aplicação substitui também os dados em
  memória, inclusive quando a cópia tem menos progresso. O download informa
  se foi iniciado ou se é necessário tentar novamente.
- A busca do Passaporte considera apenas cidades descobertas, sem distinguir
  acentos ou maiúsculas, e pode ser combinada com os filtros existentes.
- Se o navegador falhar ao guardar progresso, o jogo mantém as alterações na
  aba e avisa fora da rodada cronometrada. “Baixar cópia desta aba” inclui os
  dados disponíveis e as alterações ainda não gravadas. Dados antigos que o
  navegador não permite ler podem ficar de fora; fechar a aba perde essa
  memória temporária.
- No Quiz desktop, `1–4` respondem às alternativas, `←/→` trocam a fotografia
  e `H` usa uma dica. Os mesmos controles continuam disponíveis por toque e
  teclado no mobile, sem a legenda visual dos atalhos.
- Títulos de desempenho no resultado. Share da **partida** é um cartão PNG +
  texto, **sem** nomes de cidade; o arquivo não leva `url` separado.
- Créditos públicos no rodapé da Home e na rota técnica `?screen=credits`.

### Rede ruim e partida offline

- A entrega escolhe imagens menores em `Save-Data`, 2G e 3G, preservando a
  fotografia atual e limitando downloads especulativos.
- A galeria da Home carrega apenas as rotas próximas do viewport; a rotação de
  quatro segundos prepara no máximo a próxima foto.
- **Preparar partida offline** aparece quando a configuração da partida já está
  definida. O jogo calcula e guarda somente o shell, as cidades, imagens, áudio,
  fontes e jornada daquela partida.
- A preparação exige o Service Worker de produção. Em desenvolvimento, use
  `npm run build` seguido de `npm run preview` para testar o comportamento real.
- O pacote preparado é versionado e determinístico; mudança de modo, regras,
  rota ou formato invalida o estado “Pronto”.

## Stack e arquitetura

- **React 19 + TypeScript + Vite**
- Testes: **Vitest** (unitário) e **Playwright** (E2E, a11y, cross-browser)
- Hospedagem: **Cloudflare Worker** com assets estáticos (`worker/index.ts`)

| Pasta | Responsabilidade |
| --- | --- |
| `src/game-core/` | Reducer e regras determinísticas (sem React) |
| `src/app/` | Sessão, orquestração e efeitos |
| `src/app/network-policy.ts` | Política única para rede normal ou restrita |
| `src/app/offline-match.ts` | Coordenação e restauração de partidas preparadas |
| `src/persistence/session-storage.ts` | Estado de salvamento e cópia de emergência das alterações desta aba |
| `src/screens/QuizTourismTransition.tsx` | Passagem turística oficial; o diretório `quiz-tourism-prototype` só mantém o atalho de revisão |
| `src/screens/` | Interface React (Home, modos, quiz, resultado, Coleção…) |
| `src/competition/` | Regras e estado de disputas 1 vs 1 |
| `src/content/` | Schema e conteúdo gerado |
| `src/persistence/` | Ranking, Passaporte, Fetimons, conquistas, segredos |
| `src/collectibles/` | Catálogo e posicionamento dos Fetimons |
| `src/audio/` | Adapter e manifesto de SFX |
| `source/` | Fontes editoriais (rodadas, imagens, áudio mestre) |
| `scripts/` | Geração e validação de conteúdo e áudio |
| `worker/` | Entrypoint do Worker (serve `dist/client`) |

## Requisitos

- Node.js 22
- npm compatível com `package-lock.json`
- FFmpeg/FFprobe para sincronizar e validar áudio derivado
- Chromium, Firefox e WebKit do Playwright para E2E

## Instalação

```bash
npm ci
npx playwright install chromium firefox webkit
```

## Comandos

| Objetivo | Comando |
| --- | --- |
| Servidor local | `npm run dev` |
| Build de produção local | `npm run build` |
| Build de release (canonical/OG absolutos) | `VITE_SITE_URL=https://minasguess-web.lucasfaria947.workers.dev npm run build:release` |
| TypeScript estrito | `npm run typecheck` |
| Budget de bundle | `npm run budget` |
| Budget de bytes da Home | `npm run network:check` |
| Budget do pior pacote offline solo | `npm run offline:budget` |
| Partida solo e competição offline | `npm run offline:check` |
| Lint | `npm run lint` |
| Testes unitários | `npm run test:run` |
| E2E completo | `npm run test:e2e` |
| Matriz das 50 cidades (1280×800 e 360×740) | `npm run test:e2e:content` |
| Axe estrutural desktop/mobile | `npm run test:a11y` |
| Smoke Firefox/WebKit | `npm run test:cross-browser` |
| Capturas visuais | `npm run test:visual` |
| Verificar conteúdo derivado | `npm run content:check` |
| Regenerar conteúdo/imagens | `npm run content:generate` |
| Verificar áudio derivado | `npm run audio:check` |
| Sincronizar áudio | `npm run audio:sync` |
| Gate sem a matriz E2E | `npm run qa:core` |
| Gate local completo | `npm run qa:local` |

## Conteúdo e assets

- **50 cidades** no manifesto versionado em `src/content/generated/`.
- **100 imagens ativas** com AVIF e WebP (480, 720, 960 e 1280 px) e fallback
  JPEG em `public/content/images/`. Originais e metadados em `source/`.
- Critérios de qualidade e direitos (domínio público, CC BY, CC BY-SA etc.) e a
  auditoria de 2026-08-01:
  [`research/minasguess-image-quality-rights-audit.md`](research/minasguess-image-quality-rights-audit.md).
- **Áudio:** oito efeitos MP3 em `public/audio/` gerados a partir de mestres em
  `source/files/` e fontes CC0 em `assets/audio-sources/`. **Não há música de
  fundo** na versão web atual.
- Marca em `public/brand/` (wordmark, monograma, favicons, OG, mascote). Regras
  em [`public/brand/README.md`](public/brand/README.md).

Não edite manualmente `src/content/generated/`, `public/content/images/` nem
`public/audio/`. Altere `source/` ou `assets/audio-sources/` e rode o gerador
correspondente.

## QA

A suíte E2E cobre cinco viewports em Chromium (desktop, desktop baixo,
ultrawide, tablet, mobile), smoke em Firefox/WebKit e Axe estrutural WCAG A/AA,
incluindo `color-contrast`. Estados de contraste elevado e `forced-colors`
mantêm foco, bordas e estados de resposta legíveis.

No GitHub Actions, build/unitários, dois shards Chromium e Firefox/WebKit rodam
em paralelo. O gate completo de 31/08/2026 caiu de 16m23 para aproximadamente
8 minutos sem remover casos: 420 unitários, 288 E2E aprovados e 119 skips
previstos. `Approved web application` continua sendo o check agregador e só
passa quando todos os grupos concluem com sucesso.

Validação local de 06/09/2026: **450 testes unitários e 294 E2E aprovados**
(128 skips previstos na matriz). Unitários rodaram com dois workers; E2E em
dois shards independentes de um worker. Conteúdo, áudio, assets, build, lint,
SW e budgets passaram. O pacote preparado de Modos preserva 14 JS / 5 CSS;
a medição restrita registrou 424 kB na Home e 92 ms até Modos. Em 07/09/2026
o pior pacote solo (seis cidades de maior peso) ficou em 2,69 MB normal e
1,93 MB restrito.

A beta de **07/09/2026**, commit `47ebe55`, está publicada no Worker abaixo.
Ela inclui deadline absoluto do Quiz, contenção de foco, recuperação de
progresso nesta aba, validação e resumo de backups e busca de cidades
já descobertas. Evidências da publicação e pendências em aparelhos reais
ficam em [`RELEASE_CHECKLIST.md`](RELEASE_CHECKLIST.md).

Rotas `?screen=home|modes|instructions|quiz|result|credits|collection` existem
para revisão e testes — não são um roteador público completo. Atalhos de
protótipo e estados artificiais só existem em DEV. Em produção, `?screen=result`
exige um resultado real associado à aba; sem snapshot válido, volta à Home.

## Deploy (Cloudflare Worker)

Worker: **`minasguess-web`**  
URL atual: **https://minasguess-web.lucasfaria947.workers.dev**

```bash
# 1) Build com metadados absolutos (OG / canonical)
VITE_SITE_URL=https://minasguess-web.lucasfaria947.workers.dev npm run build:release

# 2) Publicar assets + worker (config gerada em dist/server/)
npx wrangler deploy --config dist/server/wrangler.json
```

O Worker serve `dist/client` com fallback SPA (`not_found_handling:
single-page-application`). Antes de um cutover com domínio próprio, siga
[`RELEASE_CHECKLIST.md`](RELEASE_CHECKLIST.md) (Safari real, celulares, MIME,
cache e playtest com 5–8 pessoas).

## Documentação interna

| Documento | Uso |
| --- | --- |
| [`AGENTS.md`](AGENTS.md) | Regras para agentes de IA, estado vigente e o que não reabrir |
| [`RELEASE_CHECKLIST.md`](RELEASE_CHECKLIST.md) | Checklist de publicação e dispositivos |
| [`public/brand/README.md`](public/brand/README.md) | Sistema de marca |
| [`public/result-journey/README.md`](public/result-journey/README.md) | Jornada pós-partida (recorte do Pablo) |
| [`OFFLINE_E_PERFORMANCE.md`](OFFLINE_E_PERFORMANCE.md) | Política de rede, pacote offline, Service Worker e budgets |

## Fora de escopo da beta

Por decisão de produto (ver `AGENTS.md`):

- Google Maps / mapas interativos  
- Backend, contas de usuário ou ranking global  
- Paridade com o Construct  
- Redesign visual amplo (o visual da beta está congelado salvo pedido explícito)
- Logo / favicon novos (kit da designer)
- Enxugar ou redesenhar a jornada pós-partida sem o Pablo
- Home lobby, “Jogar agora” começando o Clássico, tutorial jogável
