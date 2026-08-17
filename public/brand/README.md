# Sistema de marca MinasGuess

## Assinaturas

- `minasguess-wordmark.svg`: assinatura horizontal. Usa Londrina Solid Regular, com “Minas” em Tinta e “Guess” em Latão contornado por Tinta.
- `minasguess-monogram.svg`: assinatura compacta `MG`. Usa Londrina Solid Black sobre Mata; `M` em Papel e `G` em Latão.
- `favicon.svg`, `favicon-16.png` e `favicon-32.png`: ícones de navegador derivados do monograma.
- `safari-pinned-tab.svg`: versão monocromática para abas fixadas no Safari.
- `apple-touch-icon.png`, `icon-192.png` e `icon-512.png`: ícones para atalhos e instalação.
- `minasguess-og.png`: imagem social 1200×630 com fotografia ativa do banco do jogo.
- `mascote/`: mascote pão-de-queijo em recorte (WebP + PNG). Oito poses:
  `festa`, `bussola`, `cafe`, `foco`, `onda`, `triste`, `corrida`, `canto`
  (espelho de `Downloads/mascote/sem fundo`). Home: bussola/cafe/foco/festa +
  CTA onda. Resultado: mesma faixa do SFX final — corrida (vitória) / triste
  (derrota ou timeout). Curiosidade do Quiz: só `canto` (saindo da **direita**
  da foto + balão). Não confundir com Fetimons.

## Regras

- Preservar a leve inclinação da assinatura nas barras de navegação.
- Nas barras de navegação a assinatura permanece o **wordmark estável** (não
  alterna para o monograma no hover/foco/pressão). O monograma continua
  disponível para ícones, favicons e usos compactos fora da navbar.
- Não recolorir “Guess” sem manter contraste ou contorno em Tinta sobre fundos claros.
- Não acrescentar o triângulo da bandeira à assinatura oficial. Essa ideia está reservada para um easter egg separado.
- Os SVGs usam contornos, não dependem da fonte estar instalada no dispositivo.
- Mascote: sempre decorativo (`alt=""`, `aria-hidden`); não competir com CTAs nem
  poluir cards de modo. Preferir WebP; PNG é fallback.

## Fontes

A interface publica as fontes locais em WOFF2. Os TTF originais editáveis ficam
em `assets/font-sources/`; a SIL Open Font License da Londrina está em
`public/fonts/OFL-LondrinaSolid.txt`.
