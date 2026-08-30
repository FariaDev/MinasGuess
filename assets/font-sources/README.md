# Fontes tipográficas originais

Esta pasta preserva os TTF originais usados para gerar os WOFF2 publicados em
`public/fonts/`. O navegador não acessa estes arquivos diretamente.

Oswald saiu do runtime em 2026-08-29: a navbar oficial usa o lockup em imagem e
nenhuma tela dependia mais da família. O histórico da marca permanece no Git.

Inter e o itálico de DM Sans saíram do runtime em 2026-08-30 depois de uma
busca completa nos estilos: as telas que ainda nomeavam Inter já pertenciam à
tipografia de corpo, e o único itálico real usa Teachers na jornada do Pablo.

As conversões atuais preservam os eixos variáveis e o conjunto latino usado
pelo produto. Regenere com `npm run font:generate` (HarfBuzz `hb-subset` e
Python `fonttools[woff]`). As
licenças distribuídas com as fontes permanecem em `public/fonts/`.
