# Sistema de marca MinasGuess

## Assinaturas

- `minasguess-wordmark.svg`: assinatura horizontal. Usa Londrina Solid Regular, com “Minas” em Tinta e “Guess” em Latão contornado por Tinta.
- `minasguess-monogram.svg`: assinatura compacta `MG`. Usa Londrina Solid Black sobre Mata; `M` em Papel e `G` em Latão.
- `favicon.svg`, `favicon-16.png` e `favicon-32.png`: ícones de navegador derivados do monograma.
- `safari-pinned-tab.svg`: versão monocromática para abas fixadas no Safari.
- `apple-touch-icon.png`, `icon-192.png` e `icon-512.png`: ícones para atalhos e instalação.
- `minasguess-og.png`: imagem social 1200×630 com fotografia ativa do banco do jogo.

## Regras

- Preservar a leve inclinação da assinatura nas barras de navegação.
- Nas barras de navegação a assinatura permanece o wordmark estável (não alterna para o monograma no hover/foco/pressão). O monograma continua disponível para ícones, favicons e usos compactos fora da navbar.

- Não recolorir “Guess” sem manter contraste ou contorno em Tinta sobre fundos claros.
- Não acrescentar o triângulo da bandeira à assinatura oficial. Essa ideia está reservada para um easter egg separado.
- Os SVGs usam contornos, não dependem da fonte estar instalada no dispositivo.

## Fontes

A interface usa os arquivos locais `LondrinaSolid-Regular.ttf` e `LondrinaSolid-Black.ttf`, sob a SIL Open Font License incluída em `public/fonts/OFL-LondrinaSolid.txt`.
