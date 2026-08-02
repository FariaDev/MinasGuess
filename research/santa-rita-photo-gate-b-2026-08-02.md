# Santa Rita do Sapucaí — Gate B fotográfico

Data: 2026-08-02

## Objetivo

Substituir as duas fotografias fracas de Santa Rita do Sapucaí por um par claro,
forte e coerente com a identidade real da cidade. A troca editorial e o retorno
da cidade ao sorteio devem acontecer juntos, depois da aprovação humana deste
Gate B.

## Estado atual (pós-integração)

- Santa Rita permanece no catálogo, na coleção, nos créditos e na proveniência.
- O par aprovado (fachada + microeletrônica) foi integrado em `source/` e
  regenerado para derivados; a cidade volta ao sorteio normal (sem denylist).
- Integração em 2026-08-02 após aprovação humana do Gate B.
- Não houve commit, push ou publicação nesta integração.

## Par proposto

### 1. Fachada do Inatel

- Papel: imagem principal e pista urbana/institucional.
- Cena: entrada do Inatel, com arquitetura, jardim e marca identificável.
- Arquivo original: 4464 × 2976 px.
- Autor: Wesley Sousa (ASCOM/SEAPC/MCTI).
- Licença: CC BY 2.0.
- Fonte: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:08_04_2022-_Visita_as_Instala%C3%A7%C3%B5es_da_INATEL_(51998426870).jpg).

### 2. Microeletrônica no Inatel

- Papel: segunda imagem, mostrando de forma concreta a vocação tecnológica da
  cidade sem repetir a fachada.
- Cena: microscópio/probe sobre uma placa eletrônica.
- Arquivo original: 4464 × 2976 px.
- Autor: Wesley Sousa (ASCOM/SEAPC/MCTI).
- Licença: CC BY 2.0.
- Fonte: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:08_04_2022-_Visita_as_Instala%C3%A7%C3%B5es_da_INATEL_(51998428770).jpg).

### Reserva: letreiro do Inatel

- Papel: alternativa à fachada principal se a avaliação humana preferir uma
  pista mais explícita.
- Cena: letreiro “I love Inatel” com o edifício ao fundo.
- Arquivo original: 4464 × 2976 px.
- Autor: Wesley Sousa (ASCOM/SEAPC/MCTI).
- Licença: CC BY 2.0.
- Fonte: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:08_04_2022-_Visita_as_Instala%C3%A7%C3%B5es_da_INATEL_(51997890981).jpg).

## Avaliação visual

Cada eixo recebe de 0 a 2 pontos. A aprovação exige pelo menos 8/10, nenhum
zero e direitos compatíveis.

| Candidata | Pista da cidade | Composição | Qualidade técnica | Crop responsivo | Distinção no par | Total | Direitos |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Fachada do Inatel | 2 | 2 | 2 | 2 | 2 | 10/10 | aprovado |
| Microeletrônica | 1 | 2 | 2 | 2 | 2 | 9/10 | aprovado |
| Letreiro do Inatel (reserva) | 2 | 2 | 2 | 2 | 2 | 10/10 | aprovado |

A microeletrônica é uma pista temática, não geográfica quando vista isolada;
por isso recebe 1 nesse eixo. No par, ela complementa a fachada e materializa o
“Vale da Eletrônica” sem formar duas imagens quase iguais.

## Processamento e crops

- Originais reduzidos e recortados pelo centro, sem upscale.
- Saída proposta: PNG, RGB/sRGB, 8 bits, 1290 × 1006 px.
- Simulação mobile: crop central de 336 × 311 px.
- A fachada, o equipamento e o letreiro continuam reconhecíveis no recorte
  mobile.
- Contact sheet: `artifacts/santa-rita-photo-gate-2026-08-02/contact-sheet.png`.

## Candidatas rejeitadas

- Flickr da Prefeitura: fotografias marcadas como “All rights reserved”.
- Série antiga do Inatel/MCTI: faixa de crédito embutida na imagem.
- Fotografia de antenas: watermark visível do 500px.
- Panoramas, rios e vistas distantes: composição genérica ou pista dominante
  insuficiente.
- Fotografias de praça com 1280 px: menores do que a largura editorial de
  1290 px e exigiriam upscale.

## Integração após aprovação humana

1. Substituir os dois arquivos editoriais de Santa Rita em `source/images/`.
2. Atualizar os dois registros correspondentes em
   `source/assets/city_images/sources.json`, preservando autoria, licença e
   links de proveniência.
3. Remover Santa Rita da exclusão temporária de sorteio e ajustar os testes e a
   documentação criados especificamente para essa exclusão.
4. Executar `npm run content:generate`.
5. Executar `npm run content:check`, `npm run audio:check`, `npm run build`,
   `npm run lint`, `npm run test:run` e `npm run qa:local`.
6. Atualizar `GUIA_DE_OWNERSHIP.md` e o registro editorial afetado.

A integração não inclui commit, push nem publicação.
