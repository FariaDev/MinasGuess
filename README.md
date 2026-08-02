# MinasGuess

Aplicação React oficial e única implementação ativa do MinasGuess. O projeto
Construct foi congelado em um repositório privado separado,
`FariaDev/MinasGuess-Construct-Archive`; este repositório contém somente a
versão web aprovada e tudo o que ela precisa para ser desenvolvida e validada.

## Requisitos

- Node.js 22
- npm compatível com `package-lock.json`
- FFmpeg/FFprobe para sincronizar e validar os derivados de áudio
- Chromium, Firefox e WebKit do Playwright para os testes E2E

## Instalação

A partir da raiz do repositório:

```bash
npm ci
npx playwright install chromium firefox webkit
```

## Comandos

| Objetivo | Comando |
| --- | --- |
| Servidor local | `npm run dev` |
| Build de produção local | `npm run build` |
| Build final com canonical/OG absolutos | `VITE_SITE_URL=https://dominio-final npm run build:release` |
| TypeScript estrito | `npm run typecheck` |
| Lint | `npm run lint` |
| Testes unitários | `npm run test:run` |
| E2E completo | `npm run test:e2e` |
| Matriz das 30 cidades em 1280×800 e 360×740 | `npm run test:e2e:content` |
| Varredura estrutural Axe em desktop/mobile | `npm run test:a11y` |
| Smoke Firefox/WebKit | `npm run test:cross-browser` |
| Capturas visuais | `npm run test:visual` |
| Verificar conteúdo derivado | `npm run content:check` |
| Regenerar conteúdo/imagens | `npm run content:generate` |
| Verificar áudio derivado | `npm run audio:check` |
| Sincronizar áudio | `npm run audio:sync` |
| Gate web local completo | `npm run qa:local` |

## Fluxo atual

```text
Landing → Seleção de modo → Instruções → Quiz/feedback → Resultado
```

Modos funcionais:

- **Clássico:** seis cidades, duas imagens, até duas dicas e 30 segundos por rodada;
- **Desafio:** seis cidades, uma imagem, sem dicas, 15 segundos por rodada e 90 segundos totais.

O resultado mantém ranking local separado por modo, histórico das seis paradas, carimbo de viagem, replay e retorno à Home. A tela de créditos é acessível publicamente pelo rodapé da Home e também pela rota técnica `?screen=credits`.

## Conteúdo e assets

O manifesto versionado fica em `src/content/generated/`. As 60 imagens ativas possuem AVIF e WebP em 480, 960 e 1280 pixels, além de fallback JPEG. Os derivados ficam em `public/content/images/`; os originais e metadados versionados ficam em `source/`.

As fontes fotográficas ativas passam por auditoria visual e de direitos. Cada PNG deve ser um arquivo real de 1290×1006, 8-bit sRGB, sem mosaico, marca d’água, data, interface ou compressão severa, com enquadramento seguro para desktop e mobile e sem ampliação artificial. Os critérios de pixels e composição são conferidos manualmente; `npm run content:check` valida a parte técnica e de proveniência, mas não substitui a inspeção visual. O catálogo prioriza domínio público, CC BY e CC BY-SA; Flickr só entra com licença aberta compatível ou autorização escrita registrada. A auditoria de 2026-08-01 e a proveniência de cada imagem estão em [`research/minasguess-image-quality-rights-audit.md`](research/minasguess-image-quality-rights-audit.md). `npm run content:check` valida os bytes reais, hashes dos derivados, metadados, licenças e evidências de direitos.

Os WAVs mestres próprios ficam em `source/files/`. A aplicação publica oito
efeitos derivados em MP3 sob `public/audio/`, gerados por `audio:sync`;
`audio:check` valida nomes, leitura e duração contra os mestres sem carregar PCM
pesado na web. Eles cobrem clique, seleção, transição, acerto, erro, conclusão,
vitória final, derrota final e timeout. Como os mestres curtos de clique,
seleção e transição têm o mesmo
conteúdo, a sincronização deixa a seleção mais aguda e acrescenta uma cauda
filtrada à transição. A vitória final usa aplausos de uma pequena plateia, e a
derrota final usa um trombone triste; as duas fontes externas CC0 estão
documentadas em `assets/audio-sources/`. Erros de rodada continuam usando o
efeito curto próprio. Na tela de resultado, vitórias recebem confetti sem
interação e derrotas recebem um breve balanço no placar; ambos respeitam a
preferência de movimento reduzido. A música antiga foi retirada da versão web;
atualmente não há música de fundo.

O sistema de marca fica em `public/brand/`: wordmark, monograma `MG`, favicons, Apple touch icon, ícones instaláveis e imagem Open Graph. As regras de uso estão documentadas em `public/brand/README.md`; o triângulo da bandeira não faz parte da assinatura oficial e permanece reservado para um easter egg.

## Arquitetura

- `src/game-core/`: reducer e regras determinísticas, sem React ou APIs do navegador;
- `src/content/`: schema, manifesto e resolução de mídia;
- `src/persistence/`: ranking e progresso local;
- `src/audio/`: adapter de áudio injetável;
- `src/app/`: sessão, efeitos e composição das telas;
- `src/screens/`: Home, modos, instruções, Quiz, resultado e créditos;
- `src/design-system/`: primitivas ainda compartilhadas;
- `src/brand/`: componentes compartilhados do wordmark e do monograma.

## QA

A suíte principal cobre cinco dimensões em Chromium: desktop, desktop baixo, ultrawide, tablet e mobile. Um smoke dedicado executa o fluxo público em Firefox e WebKit, e Axe verifica regras estruturais WCAG A/AA nas telas principais. A regra automatizada de contraste fica fora do gate para não alterar silenciosamente a paleta canônica congelada; contraste continua sendo uma revisão explícita de design/acessibilidade. Além dos fluxos completos, `all-cities-content.spec.ts` usa oito seeds determinísticos para exercitar todas as 30 cidades, as duas imagens, as duas dicas e as curiosidades em desktop baixo e mobile.

Rotas `?screen=home`, `?screen=modes`, `?screen=instructions`, `?screen=quiz`, `?screen=result` e `?screen=credits` existem para revisão e testes. Não constituem um roteador público completo.

## Build

O bundle estático é gerado em:

```text
dist/client/
```

O build comum não inventa um domínio. Quando `VITE_SITE_URL` é fornecido, o build injeta canonical, `og:url` e URLs sociais absolutas; `build:release` falha se esses metadados não aparecerem no HTML final.

Antes do cutover, siga [`RELEASE_CHECKLIST.md`](RELEASE_CHECKLIST.md), incluindo Safari e celulares reais.
