# Revisão editorial e expansão para 40 cidades

Data da revisão: **2026-08-12**
Escopo final: **40 cidades, 80 imagens ativas, duas pistas por cidade**.

## Motivação e critério editorial

O lote continua o recorte do Sul de Minas e o critério herdado da expansão 37:
sempre que a disponibilidade de imagens abertas permitir, cada par combina duas
dimensões — patrimônio + natureza, cívico + urbano, cultura + fazenda. O plano
desta rodada está em `research/minasguess-expansion-plan-next.md`.

Cruzília era a candidata P0 do backlog de 37. Capitólio entra pelo cânion de
Furnas, identidade que o catálogo ainda não tinha. Passos entra como polo
urbano do sudoeste, em vez de mais uma igreja, cachoeira ou Cristo local.

## Três cidades acrescentadas

| cidade | diversidade acrescentada | par visual | fontes factuais primárias/institucionais |
| --- | --- | --- | --- |
| Cruzília | cultura de praça + fazenda histórica | Cine Vitória + Fazenda Traituba | [ABCCMM — Museu do Mangalarga](https://www.abccmm.org.br/projeto/museu); Cine Vitória tombado (ipatrimonio / prefeitura) |
| Capitólio | cânions / Mar de Minas | Canyon no Lago de Furnas + Mirante | [Prefeitura de Capitólio](https://www.capitolio.mg.gov.br/) |
| Passos | polo urbano do sudoeste | Antigo Fórum + Praça do Rosário / Casa da Cultura | patrimônio cívico no centro; aéreo Enio1966 |

Os textos do jogo são paráfrases editoriais curtas. As páginas acima foram
usadas para conferir fatos; nenhum texto foi copiado literalmente.

## Decisões de enquadramento

- **Cruzília:** Cine Vitória + Traituba. A Queijaria Cruzília (série Paulo SP
  DSC06344/48/52/54) ficou de fora: o branding **CRUZÍLIA** na fachada e no
  interior é spoiler de quiz. Queijos entram só na curiosidade e nas dicas.
  O recorte do cinema enviesa à esquerda porque a árvore domina o centro do
  original; o letreiro “CINE” permanece legível.
- **Capitólio:** cânion ao nível da água + mirante. Não foram usados dois
  paredões quase iguais.
- **Passos:** a Avenida da Moda (Panoramio, 3648×2432) falhou a auditoria
  visual — rua comercial genérica, sem marco identificável. Dois aéreos da
  mesma série Enio1966 arriscavam a mesma cena. O par final é **Antigo Fórum**
  (patrimônio cívico; letreiro “FORUM” não nomeia a cidade) + **aéreo da Praça
  do Rosário e Casa da Cultura** (escala urbana do polo).

Reservas não ativadas: Muzambinho (Cristo colide com Elói Mendes; par Matriz +
vista fica para depois), São João Batista do Glória, Delfinópolis, Fama,
Piumhi, Alpinópolis. Jacutinga continua NO: feira 1130×780 e estação 800×508
abaixo do mínimo sem upscale.

## Proveniência das 6 imagens ativadas

Todas as páginas abaixo declaravam CC BY-SA no momento da verificação. O
download veio do URL original indicado pela própria página de arquivo; cada
imagem foi recortada para 1290×1006, sem ampliação, convertida a PNG RGB 8-bit
sRGB e registrada em `source/assets/city_images/sources.json`.

| asset | cidade / assunto | página do arquivo | autor | licença | original |
| --- | --- | --- | --- | ---: | ---: |
| `cruzilia-1` | Cruzília — Cine Vitória | [CineVitoria-2011.JPG](https://commons.wikimedia.org/wiki/File:CineVitoria-2011.JPG) | Helpunk | CC BY-SA 3.0 | 2048×1536 |
| `cruzilia-2` | Cruzília — Fazenda Traituba | [Fazenda Traituba… DSC06085.jpg](https://commons.wikimedia.org/wiki/File:Fazenda_Traituba,_Cruzilia,_MG_-_2023-11-10_-_DSC06085.jpg) | Paulo SP | CC BY-SA 4.0 | 5184×3888 |
| `capitolio-1` | Capitólio — Canyon no Lago de Furnas | [Canyon no Lago de Furnas.jpg](https://commons.wikimedia.org/wiki/File:Canyon_no_Lago_de_Furnas.jpg) | João Paulo Domingos Terrazam | CC BY-SA 4.0 | 7564×5000 |
| `capitolio-2` | Capitólio — Mirante do Lago de Furnas | [Mirante do Lago de Furnas - Capitólio, MG.jpg](https://commons.wikimedia.org/wiki/File:Mirante_do_Lago_de_Furnas_-_Capit%C3%B3lio,_MG.jpg) | Ana Di Tullio | CC BY-SA 4.0 | 4272×2848 |
| `passos-1` | Passos — Antigo Fórum | [Antigo Fórum de Passos.jpg](https://commons.wikimedia.org/wiki/File:Antigo_F%C3%B3rum_de_Passos.jpg) | Saimouns | CC BY-SA 4.0 | 4160×3120 |
| `passos-2` | Passos — Praça do Rosário e Casa da Cultura | [Passos - Praça do Rosário e Casa da Cultura.jpg](https://commons.wikimedia.org/wiki/File:Passos_-_Pra%C3%A7a_do_Ros%C3%A1rio_e_Casa_da_Cultura.jpg) | Enio1966 | CC BY-SA 4.0 | 5520×3680 |

## Gates

- `npm run content:generate` precisa produzir 40 cidades, 80 assets, 480
  variantes e 80 fallbacks.
- `npm run content:check` precisa validar bytes, dimensões, direitos e
  proveniência das 80 imagens.
- A matriz `npm run test:e2e:content` deve visitar todas as cidades em desktop e
  mobile, abrir as duas fotos, as duas dicas, a curiosidade e o crédito.
- A revisão humana deve conferir novamente os recortes em 1280×800 e 360×740
  antes de publicar.
