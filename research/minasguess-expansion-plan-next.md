# Plano de expansão editorial — pós-37 cidades

Data da pesquisa: **2026-08-12**  
Escopo: curto-lista de municípios do Sul de Minas **fora** do catálogo atual (37), com pares de imagem de licença aberta e qualidade suficiente para o pipeline (crop 1290×1006 sem upscale).  
Status: **implementado em 2026-08-12** — catálogo live 40/80 (Cruzília + Capitólio + Passos). Detalhe do lote em `research/minasguess-editorial-expansion-40.md`.

## 1. Contexto do catálogo atual

- **37 cidades / 74 imagens** (2 pistas por cidade).
- Fontes oficiais: `source/files/classic_rounds.json`, `source/images/`, `source/assets/city_images/sources.json`.
- Gates hard-coded em `CITY_COUNT = 37` (`scripts/content-pipeline.ts`), `schema.ts` `.length(37)`, `MAX_CITY_COUNT = 37` (`src/game-core/rules.ts`), `scripts/content-check.mjs`, testes de conteúdo e E2E.
- Critério visual (herdado da expansão 37): duas dimensões distintas por cidade; licenças PD / CC0 / CC BY / CC BY-SA; originais preferencialmente ≥ ~2000 px no lado longo; sem marca d’água, mosaico ou paisagem genérica intercambiável.
- Backlog já documentado em `research/minasguess-editorial-expansion-37.md`: **Cruzília** (P0), **Jacutinga** (forte editorialmente, fraca em arquivos abertos).

## 2. Meta proposta desta rodada

| meta | valor | motivo |
| --- | --- | --- |
| Alvo de catálogo | **40 cidades / 80 imagens** (+3) | lote pequeno, revisável, mesmo ritmo da expansão 30→37 |
| Alternativa | 42 / 84 (+5) | só se Capitólio + segundo lote passarem auditoria visual humana no mesmo sprint |
| Não meta | reabrir Maps, backend, ranking global | fora do escopo AGENTS.md |

Sugestão de lote **GO** para implementação (ordem) — **atualizado após onda Grok 4.5 high (2026-08-12)**:

1. **Cruzília** — GO (par **Cine Vitória + Fazenda Traituba**; ver spoiler da Queijaria)  
2. **Capitólio** — GO (Canyon Furnas + Mirante)  
3. **Passos** — GO como 3ª cidade (fórum cívico + Av. da Moda)

Descartados nesta rodada: Muzambinho (colisão com Cristo de Elói Mendes), Natércia (par só-igreja), Jacutinga (arquivos fracos).

## 3. Ranking de candidatos (pesquisa 2026-08-12)

Escala de prontidão: **GO** = dois frames abertos, específicos e crop-safe; **MAYBE** = identidade boa mas par incompleto/genérico; **NO** = só brasão/baixa res/genérico.

| # | cidade | prontidão | identidade editorial | par visual proposto | nota de qualidade |
| ---: | --- | --- | --- | --- | --- |
| 1 | **Cruzília** | **GO** | Cine Vitória + queijos + Mangalarga / fazendas históricas | Cine Vitória + Queijaria *ou* Traituba | excelentes originais 2k–5k; museu do cavalo sem foto aberta óbvia no Commons |
| 2 | **Capitólio** | **GO** | cânions / “Mar de Minas” no Lago de Furnas | cânion paredão + mirante/cachoeira de escarpa | vários 3k–7k CC BY-SA; evitar dois cânions idênticos |
| 3 | **Muzambinho** | **MAYBE→GO** | Cristo local + panorama cafeeiro/urbano | Cristo de Muzambinho + panorama Parcial Muzambinho | Cristo 2448×3264 OK; segundo frame precisa checagem de especificidade |
| 4 | **Natércia** | **MAYBE** | matriz + cidade pequena da Mantiqueira | Matriz CC0 3456×4608 + segundo templo/centro | segundo frame mais fraco; risco de “só mais uma igreja” |
| 5 | **Passos** | **MAYBE** | polo urbano do sudoeste (fórum, moda, museu) | Antigo Fórum 4160×3120 + Av. da Moda 3648×2432 | bom arquivo, identidade menos icônica que Capitólio/Cruzília |
| 6 | **São Sebastião do Paraíso** | **MAYBE** | café / cerrado | Cafezal em Flor 4950×3300 + horizonte | falta marco urbano inequívoco de alta res |
| 7 | **São Gonçalo do Sapucaí** | **MAYBE fraco** | matriz + serra | fotos CC BY-SA ~2592×1456 | crop mobile apertado; matriz histórica baixa res |
| 8 | **Jacutinga** | **NO (agora)** | malhas + matriz + ferrovia | matriz 1536×2048 + feira 1130×780 / estação 800×508 | identidade forte, arquivos fracos — confirma backlog |
| 9 | **Poço Fundo / Inconfidentes / Careaçu / Conceição do Rio Verde** | **NO** | — | brasões, PD minúsculo ou paisagem vaga | não ativar |

## 4. Pares recomendados (com proveniência)

### 4.1 Cruzília — prioridade de implementação

| slot | uso no jogo | arquivo Commons | autor | licença | pixels | URL página |
| --- | --- | --- | --- | --- | ---: | --- |
| A (primário urbano) | patrimônio cultural identificável | `CineVitoria-2011.JPG` | Helpunk | CC BY-SA 3.0 | 2048×1536 | https://commons.wikimedia.org/wiki/File:CineVitoria-2011.JPG |
| B (patrimônio rural) | Fazenda Traituba | `Fazenda Traituba… DSC06085.jpg` (alts Traiatuba DSC06107/06131) | Paulo SP | CC BY-SA 4.0 | 5184×3888 | https://commons.wikimedia.org/wiki/File:Fazenda_Traituba,_Cruzilia,_MG_-_2023-11-10_-_DSC06085.jpg |
| ~~B queijaria~~ | **NO-GO como pista** | `Queijaria… DSC06352/48/54` | Paulo SP | CC BY-SA 4.0 | 5k | — |
| backup urbano | praça / vista | `Vista parcial de Cruzília MG - panoramio.jpg` | Bruno Carvalho Leal | CC BY 3.0 | 4000×3000 | https://commons.wikimedia.org/wiki/File:Vista_parcial_de_Cruz%C3%ADlia_MG_-_panoramio.jpg |
| backup praça | praça Monsenhor | `Praça Monsenhor João Câncio.jpg` | Túllio M Franca | CC BY-SA 4.0 | 3280×1848 | https://commons.wikimedia.org/wiki/File:Pra%C3%A7a_Monsenhor_Jo%C3%A3o_C%C3%A2ncio.jpg |

**Par final (Grok review):** Cine Vitória (A) + Traituba (B) — **cultura urbana + fazenda histórica**.  
**Queijaria = spoiler de quiz:** interiors com branding **"CRUZÍLIA"** legível → manter queijos só na **curiosidade/dicas**, nunca como frame.  
**Crop Cine Vitória:** árvore domina o centro; enviesar recorte para a fachada do cinema (bias à esquerda no original).  
Não usar dois panoramas de praça.

Eixos factuais (parafrasear; não copiar):

- Cine Vitória tombado / marco da praça principal (ipatrimonio / prefeitura / listas WLM).  
- Queijos de Cruzília reconhecidos na rota turística regional (Estrada Real / turismo Caxambu).  
- Museu Nacional do Cavalo Mangalarga Marchador na Praça da Matriz (ABCCMM: https://www.abccmm.org.br/projeto/museu) — **usar no texto**; só virar pista visual se aparecer original aberto legível.

Rascunho editorial (revisar na ativação):

- Curiosidade: `Cruzília reúne o Cine Vitória na praça principal, a tradição dos queijos da Mantiqueira e o Museu Nacional do Cavalo Mangalarga Marchador.`  
- Dica 1: `Pense em uma cidade alta da Mantiqueira ligada a cinema de praça, queijos e cavalos de raça.`  
- Dica 2: `Cine Vitória, queijarias premiadas e o museu do Mangalarga Marchador apontam para Cruzília.`  
- Distratores sugeridos: `caxambu`, `baependi`, `sao-lourenco`, `aiuruoca`, `carrancas`, `lavras`.

### 4.2 Capitólio — segunda prioridade

| slot | uso | arquivo | autor | licença | pixels | página |
| --- | --- | --- | --- | --- | ---: | --- |
| A | cânion icônico | `Canyon no Lago de Furnas.jpg` | João Paulo Domingos Terrazam | CC BY-SA 4.0 | **7564×5000** | https://commons.wikimedia.org/wiki/File:Canyon_no_Lago_de_Furnas.jpg |
| B | mirante / lago | `Mirante do Lago de Furnas - Capitólio, MG.jpg` | Ana Di Tullio | CC BY-SA 4.0 | 4272×2848 | https://commons.wikimedia.org/wiki/File:Mirante_do_Lago_de_Furnas_-_Capit%C3%B3lio,_MG.jpg |
| B alt | cachoeira de escarpa | `Cachoeira - Escarpas do Lago - Capitólio, MG.jpg` | Ana Di Tullio | CC BY-SA 4.0 | 4272×2848 | https://commons.wikimedia.org/wiki/File:Cachoeira_-_Escarpas_do_Lago_-_Capit%C3%B3lio,_MG.jpg |
| backup | cânion clássico | `Capitólio - Cânion.jpg` | Claudio JJ | CC BY-SA 4.0 | 3008×2000 | https://commons.wikimedia.org/wiki/File:Capit%C3%B3lio_-_C%C3%A2nion.jpg |
| backup | Canion Mar de Minas | `Canion Mar de Minas.JPG` | Dacosta00 | CC BY-SA 3.0 | 4608×3456 | https://commons.wikimedia.org/wiki/File:Canion_Mar_de_Minas.JPG |

**Par preferido:** Canyon no Lago de Furnas + Mirante (ou Cachoeira Escarpas) — **geologia de cânion + lago/mirante**, não dois paredões iguais.  
Verificado via Commons API (2026-08-12): `Canyon no Lago de Furnas.jpg` tem descrição *"Canyon no lago de Furnas - Capitólio - MG"* e categoria `Capitólio (Minas Gerais)`; o mirante idem.  
Fontes institucionais: prefeitura https://www.capitolio.mg.gov.br/ e páginas de turismo de cânions/Furnas.

Rascunho:

- Curiosidade: `Capitólio ficou conhecido pelos cânions e paredões rochosos do Lago de Furnas, o chamado Mar de Minas.`  
- Dica 1: `Procure paredões altos e águas de represa no sudoeste mineiro.`  
- Dica 2: `Cânions de Capitólio e o Lago de Furnas fecham a resposta.`  
- Distratores: `guape`, `alfenas`, `lambari`, `varginha`, `guaxupe`, `passos` (se Passos entrar depois).

### 4.3 Terceira vaga — **Passos** (recomendado pela onda Grok)

Ranking Grok high: **Passos GO > Muzambinho MAYBE > Natércia NO**.

Motivo: o catálogo já tem muitas igrejas, cachoeiras e café; Elói Mendes já cobre “Cristo local”. Passos acrescenta **polo urbano/comercial do sudoeste** (Av. da Moda + fórum), complementando Cruzília (cultura rural) e Capitólio (cânions).

| slot | arquivo | autor | licença | pixels | página |
| --- | --- | --- | --- | ---: | --- |
| A cívico | `Antigo Fórum de Passos.jpg` | Saimouns | CC BY-SA 4.0 | 4160×3120 | https://commons.wikimedia.org/wiki/File:Antigo_F%C3%B3rum_de_Passos.jpg |
| B comércio | `Av da Moda... - panoramio.jpg` | Mateus Tomé | CC BY-SA 3.0 | 3648×2432 | https://commons.wikimedia.org/wiki/File:Av_da_Moda..._-_panoramio.jpg |

Rascunho:

- Curiosidade: `Passos é um dos principais polos urbanos do sudoeste mineiro, com tradição comercial na Avenida da Moda e patrimônio cívico marcado pelo antigo fórum no centro.`  
- Dica 1: `Pense em uma cidade média do sudoeste mineira ligada a comércio de moda e prédios cívicos.`  
- Dica 2: `Avenida da Moda e o Antigo Fórum apontam para Passos.`  
- Distratores: `guaxupe`, `alfenas`, `varginha`, `guape`, `machado`, `lavras`.

**Muzambinho (reserva):** Cristo 2448×3264 + Parcial 4096×2304 — só se Passos falhar na auditoria visual.  
**Natércia:** não nesta rodada (igreja+igreja).

### 4.4 Jacutinga — manter em backlog

| candidato | pixels | problema |
| --- | --- | --- |
| Matriz Santo Antônio (Py4nf) | 1536×2048 | passa no mínimo, mas sozinho |
| Feira de malhas | 1130×780 | **abaixo** do confortável para 1290×1006 (upscale proibido) |
| Estação ferroviária | 800×508 | rejeitar |
| Panorâmica 22267×2612 | strip extremo | crop mobile vira faixa genérica |
| Edifício Guerreiro | 2466×3097 | sem identidade de “cidade das malhas” |

Só reabrir quando existir foto aberta de comércio/malhas ou estação ≥ ~2000 px no lado longo.

## 5. Checklist técnico de ativação (quando autorizado)

Ordem sugerida — **não pular o gate**:

1. Baixar originais → crop manual 1290×1006 PNG 8-bit sRGB → `source/images/img_<id>-animation 1-000.png` e `…-001.png`.  
2. Registrar cada frame em `source/assets/city_images/sources.json` (autor, title, sourceUrl, imageUrl, license, processing, etc.).  
3. Acrescentar rodada em `source/files/classic_rounds.json` (`id`, `cidadeCorreta`, `curiosidade`, `dicas`×2, `distractorCityIds` 4–10, `imagens`×2).  
4. Atualizar **todos** os contadores 37/74:
   - `scripts/content-pipeline.ts` `CITY_COUNT`
   - `scripts/content-check.mjs`
   - `src/content/schema.ts` `.length(N)` e mins de assets/attributions
   - `src/game-core/rules.ts` `MAX_CITY_COUNT`
   - testes (`content.test.ts`, e2e content matrix, seeds)
   - `source/README.md` + este research + entrada em `GUIA_DE_OWNERSHIP.md`
5. Rebalancear `distractorCityIds` de cidades vizinhas para incluir os novos IDs onde fizer sentido.  
6. `npm run content:generate && npm run content:check && npm run qa:local`  
7. Revisão humana dos crops em 1280×800 e 360×740 antes de publicar.

## 6. Melhorias de catálogo atual (não-bloqueantes)

Backlog visual já listado na expansão 37 — manter paralelo, **não misturar** com o PR de +3 cidades se possível:

- Extrema: diversificar além da Cachoeira do Salto  
- Campanha: sair do par só-catedral  
- Maria da Fé: oliveiras / estação se houver original aberto  
- Alfenas: UNIFAL ou margem de Furnas mais legível  

## 7. Pesquisa e subagentes (esta sessão)

| onda | modelo | reasoning | papel | resultado |
| --- | --- | --- | --- | --- |
| Luna ×3 | `gpt-5.6-luna` via `openai-codex` | `xhigh` | Cruzília / Jacutinga+alts / scan regional | **web_search/extract dos filhos falharam** (Firecrawl não configurado no runtime de subagente). Filhos caíram para curl/HTML; ainda em andamento ou degradados. |
| Pai (esta sessão) | modelo da sessão | — | Commons API + open_page/web_search | **fonte principal** deste plano (`research/_expansion_priority_files.json`, `_expansion_capitolio_pocofundo.json`) |
| Grok ×3 | `grok-4.5` / `xai-oauth` | `high` | critique de pares + 3ª cidade + checklist 37→N | **concluída** (`deleg_4ca4173f`, ~6m45s): Queijaria=spoiler; Passos=3ª; checklist PR completo |

Config aplicada:

```text
delegation.provider = openai-codex
delegation.model = gpt-5.6-luna
delegation.reasoning_effort = xhigh
delegation.child_timeout_seconds = 900
delegation.max_iterations = 60
```

Backup pré-mudança: `~/.hermes/backups/config-pre-delegation-cities-*.yaml`.

**Bloqueio operacional importante:** subagentes não herdaram web search funcional nesta máquina. Para ondas futuras de pesquisa de conteúdo, preferir:

- pesquisa no agente pai com Commons API (`action=query`) + `open_page`, ou  
- instruir filhos a usar **somente** `terminal`+`curl`/`python3` urllib (sem `web_search`/`web_extract`), ou  
- configurar Firecrawl/Nous managed web tools.

## 8. Decisão pedida ao owner

Recomendação consolidada (pesquisa pai + Grok high):

1. Lote **40**: Cruzília + Capitólio + **Passos**.  
2. Cruzília: **Cine + Traituba** (não Queijaria).  
3. Capitólio: **Canyon + Mirante**.  
4. Autorizar download/crop + bump 37→40.

Checklist de código (resumo Grok task 3):  
`content-pipeline CITY_COUNT`, `content-check.mjs`, `schema.ts` length/mins, `MAX_CITY_COUNT`, `city-rare-lines.ts`, testes unit/e2e (`expectedCities`, collection counts), docs + `GUIA_DE_OWNERSHIP.md`, depois `content:generate` + `qa:local`.

### Atualização Luna shortlist (task 3, 2026-08-12)

Arquivo: `research/sul-de-minas-open-image-shortlist.md`  
Tasks 1–2 (Cruzília/Jacutinga) **timeout** após 900s (web quebrado + loop curl).

Candidatos extras com pares fortes (além do lote 40):

| prioridade futura | cidade | gancho | nota Luna |
| --- | --- | --- | ---: |
| +1 | São João Batista do Glória | Quelé + matriz / Canastra | 5/5 |
| +2 | Delfinópolis | porto/represa Furnas + Canastra | 4,5 |
| +3 | Fama | ancoradouro + Cristo | 4,5 |
| +4 | Piumhi | Belinha + vista Canastra | 4 |
| +5 | Alpinópolis | Parque Bíblico + vista | 4 |

**Passos — pares alternativos Luna (talvez melhores que Fórum+Av. da Moda):**  
aéreos 5520×3680 CC BY-SA 4.0 — Praça do Rosário/Casa da Cultura + região central/Praça da Matriz (Enio1966). Preferir na auditoria visual se Av. da Moda parecer genérica demais.

**Muzambinho — upgrade vs Cristo:**  
Matriz de São José 4160×3120 + Vista parcial 4160×3120 (Ernani Zimmermann Viana, CC BY-SA 4.0) — reserva mais limpa que o par Cristo (colisão Elói Mendes).

Dados brutos movidos para `research/_luna_scan/` (não na raiz do repo).
