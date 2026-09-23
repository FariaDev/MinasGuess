# Sistema de marca MinasGuess

## Assinaturas

- `minasguess-wordmark.svg`: assinatura horizontal tipográfica (kit anterior). Em Créditos o wordmark CSS segue a navbar: Minas em `#DDA729`, Guess em `#24382F`.
- `minasguess-navbar.png` / `.webp`: lockup da navbar (wordmark + queijim da Maria). A tentativa de montar Oswald + PNG separado voltou atrás — o recorte único encaixa melhor.
- `minasguess-navbar-queijo.png` / `.webp`: queijim recortado, guardado para se a composição voltar.
- `minasguess-monogram.svg` / `.png`: ícone `MG` único — o GOAT geométrico (campo claro, M latão, G Guess, pino no canto).
- `favicon.svg`: o mesmo MG, sem pino. Segue o tema (campo `#24382F` no claro, pó de pedra no escuro). PNG 16/32 é fallback escuro.
- `safari-pinned-tab.svg`: versão monocromática para abas fixadas no Safari.
- `apple-touch-icon.png`, `icon-192.png` e `icon-512.png`: ícones para atalhos e instalação.
- `minasguess-og-v2.png`: imagem social vigente 1200×630 com o lockup atual e
  fotografia ativa do banco do jogo. Gere novamente com `npm run brand:social`
  quando o lockup ou a composição mudar. O manifesto ao lado vincula o PNG ao
  template, lockup e renderer sem exigir que outra plataforma redesenhe a arte.
  `minasguess-og.png` permanece como template legado da composição e para
  compatibilidade com prévias antigas.
- `mascote/`: mascote pão-de-queijo em recorte (WebP + PNG). Oito poses:
  `festa`, `bussola`, `cafe`, `foco`, `onda`, `triste`, `corrida`, `canto`
  (espelho de `Downloads/mascote/sem fundo`). Home: bussola/cafe/foco/festa +
  CTA onda. Resultado: mesma faixa do SFX final — corrida (vitória) / triste
  (derrota ou timeout). Curiosidade do Quiz: só `canto` (saindo da **direita**
  da foto + balão). Não confundir com Fetimons.

## Regras

- URLs de brand carregam a versão da arte (`?v=6`, constante
  `BRAND_ASSET_VERSION` em `src/brand/assets.ts`), porque o cache HTTP desses
  arquivos é longo (30 dias). Ao substituir qualquer arquivo de `brand/`,
  incremente a versão também em `index.html`, `public/site.webmanifest` e
  `public/ai-catalog.json`.

- A assinatura da navbar fica nivelada, sem inclinação.
- Nas barras de navegação a assinatura é o **lockup estável** (imagem; não
  alterna para o monograma), inclusive em Créditos.
- Guess (`#24382F`) só aparece como letra em fundo claro. Ícone vigente: campo claro, G na tinta, pino no canto.
- Não acrescentar o triângulo da bandeira à assinatura oficial. Essa ideia está reservada para um easter egg separado.
- Os SVGs usam contornos, não dependem da fonte estar instalada no dispositivo.
- Mascote: sempre decorativo (`alt=""`, `aria-hidden`); não competir com CTAs nem
  poluir cards de modo. Preferir WebP; PNG é fallback.

## Fontes

A interface publica as fontes locais em WOFF2. Os TTF originais editáveis ficam
em `assets/font-sources/`; a SIL Open Font License da Londrina está em
`public/fonts/OFL-LondrinaSolid.txt`.
