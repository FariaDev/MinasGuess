# Fontes editoriais da aplicação web

Esta pasta torna o MinasGuess Web independente da implementação Construct 3.
Ela contém somente as fontes necessárias para reproduzir o conteúdo publicado:

- `files/classic_rounds.json`: 50 rodadas editoriais;
- `assets/city_images/sources.json`: créditos, licenças e caminhos das imagens;
- `images/`: 100 imagens ativas;
- `files/mg_audio_*.wav`: seis WAVs mestres próprios usados pelo pipeline.

## Política das imagens

Cada registro ativo precisa ter autor, título, origem, licença, termos, URL da
licença, risco de copyright, tratamento e evidência de atribuição. O pipeline
confere nos bytes reais o formato, as dimensões 1290×1006, 8-bit sRGB, RGB,
hashes dos PNGs e a consistência da proveniência. Cada AVIF, WebP e JPEG gerado
também é decodificado para validar formato, dimensões, espaço de cor e canais,
além de ter seu hash registrado. A ausência de
mosaico, marca d’água, data, interface, compressão severa e ampliação artificial
é critério da auditoria visual manual registrada no relatório; não é uma
detecção automática feita apenas pelos metadados do arquivo. O recorte deve
manter uma composição legível em 1280×800 e 360×740, e os dois frames da mesma
cidade precisam ser distintos.

O catálogo aceita domínio público, CC0, CC BY e CC BY-SA compatíveis com a
distribuição e os recortes do jogo. Registros Flickr marcados “All rights
reserved” ou com licença NC/ND são bloqueados; uma página pública não é prova
de autorização. Um original da equipe (`team-submission`, licença
`Authorized original`) só entra com autorização explícita do owner e fica
versionado em `source/images/`; hoje isso vale só para a Prainha de Machado,
restaurada no frame 0. A auditoria histórica das primeiras 60 imagens está em
`research/minasguess-image-quality-rights-audit.md`; a revisão de 37 cidades
está em `research/minasguess-editorial-expansion-37.md`; o lote de 40 está em
`research/minasguess-editorial-expansion-40.md`.

Os 18 registros históricos da aplicação web foram copiados byte a byte do
snapshot final preservado no repositório privado
`FariaDev/MinasGuess-Construct-Archive`. As 12 cidades adicionadas em 2026 e
as substituições da auditoria de imagens têm fontes abertas independentes; os
PNGs atuais em `source/images/` e seus registros em `sources.json` são a
proveniência oficial do catálogo web.

Em 2026-08-01, doze cidades foram acrescentadas diretamente nesta fonte web,
com 24 PNGs do Wikimedia Commons e seus registros editoriais/licenças. A
pesquisa factual e a proveniência estão em
`research/minasguess-city-expansion-30.md`.

Commit de proveniência do arquivo:

```text
933e2b0787e137dd450327be3b295c6e93d13044
```

Depois do corte de 2026-07-26, estas cópias passam a ser as fontes oficiais da
aplicação web. Alterações futuras devem acontecer aqui e ser seguidas por:

```bash
npm run content:generate
npm run audio:sync
npm run qa:local
```

Não edite manualmente `src/content/generated/`, `public/content/images/` ou
`public/audio/`; esses caminhos são derivados.

Em 2026-08-09, o catálogo passou a 37 cidades. A expansão acrescentou
Brazópolis, Cristina, Piranguinho, Guaxupé, Guapé, Cambuquira e Carrancas, com pares visuais complementares. Santa
Rita do Sapucaí também deixou de usar duas pistas do Inatel: o segundo frame
agora mostra o Rio Sapucaí e a paisagem urbana. A seleção factual e a proveniência desse lote estão em
`research/minasguess-editorial-expansion-37.md`.

Em 2026-08-12, o catálogo passou a 40 cidades. A expansão acrescentou
Cruzília, Capitólio e Passos, ainda no recorte do Sul de Minas, com pares
visuais de dimensões distintas. A seleção factual e a proveniência estão em
`research/minasguess-editorial-expansion-40.md`.

Ainda em 2026-08-12, o catálogo passou a 46 cidades. A expansão acrescentou
Paraguaçu, Conceição dos Ouros, Ibiraci, Bom Repouso, Piranguçu e Delfim
Moreira, a partir do lote dual-KEEP da pesquisa Gate A.

Na mesma data, o catálogo passou a 49 cidades. A expansão acrescentou São
Gonçalo do Sapucaí, Poço Fundo e São Sebastião do Rio Verde, a partir do lote
dual-KEEP da onda ZA–ZJ.

Ainda em 2026-08-12, o catálogo passou a 50 cidades. A expansão acrescentou
Arantina (cruzamento ferroviário + torres da antiga cerâmica), a partir do
recorte PR que mantém FERREA e os trilhos no 360×740.

Em 2026-08-16, quatro frames ativos foram substituídos sem mudar o tamanho
do catálogo: `passa-quatro-1` (Maria Fumaça 332, sem letreiro),
`monte-siao-1` (Cerâmica 04, sem etiqueta), `carmo-de-minas-1` (coreto sem
a data `05/01/2012`) e `camanducaia-2` (chalé de Monte Verde).

Ainda em 2026-08-16, um segundo lote da classe panorama/vale: `tres-pontas-1`
(serra com as três pontas), `andradas-1` (núcleo urbano), `andradas-2`
(decolagem de asa-delta), `itajuba-2` (cidade + Pedra Aguda) e
`itamonte-2` (Pedra do Picu, sem a data). `goncalves-2` ficou sem substituta
aberta melhor que o atual.
