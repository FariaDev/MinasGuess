# Auditoria editorial do catálogo 40 + Gate A do lote seguinte

Data: **2026-08-12**  
Orquestração: 25+ filhos Grok 4.6 (visão, texto, diversidade, direitos, candidatas) + 4 `codex exec` `gpt-5.6-luna` reasoning **max**.  
Catálogo live: **40 / 80**. Fotos do 40 **não** foram trocadas neste passo, salvo o P0 de Machado (abaixo), que espera aprovação.

Pesquisa concluída para o Gate A das cidades novas. Os textos fracos já aplicados no `source/` estão na seção 4.

## 1. P0 — foto de Machado é de outro estado

O frame 0 de Machado (`img_machado-animation 1-000.png`, crédito “Santuário Menino Jesus de Praga”) é o **Santuário Arquidiocesano Menino Jesus em Brazlândia, DF**.

Prova:

- Commons `File:Fachada_Santuario_Menino_Jesus.jpg` está na categoria **Brazlândia**.
- A página [pt.wikipedia.org/wiki/Santuário_Menino_Jesus_de_Praga](https://pt.wikipedia.org/wiki/Santuário_Menino_Jesus_de_Praga) usa o mesmo ficheiro e localiza o templo no Distrito Federal.
- Machado-MG **tem** um santuário homônimo (Diocese de Guaxupé); o arquivo errado é de outro prédio.

O frame 1 (Ponte do Rio Sapucaí, Commons `Ponte do Rio Sapucaí.jpg`, categoria Machado) está correto.

**Pedido no Gate A:** o frame 0 **não tem substituto aberto agora**. Varredura Commons (categoria Machado, geosearch 10 km, Wikidata, Openverse): só a ponte passa o crop. O resto é bandeira, brasão, mapa, caixa de supermercado, bueiro CEMIG. Flickr da praça/campus é ARR e pequeno. Relatório: `research/_grok_review/machado-fix.md`.

Enquanto isso a rodada mostra um templo de Brasília. Não inventar segundo recorte da mesma ponte. Reabrir só com original PD/CC do santuário real, da matriz ou do campus IFSULDEMINAS ≥ crop 1290×1006.

## 2. Spoilers de nome nas fotos (não trocados)

| cidade | o que o jogador lê | status |
| --- | --- | --- |
| passa-quatro frame 0 | letreiro **PASSA QUATRO** na estação | SPOILER-RISK |
| itajuba frame UNIFEI | **UNIVERSIDADE FEDERAL DE ITAJUBÁ** no toldo | SPOILER-RISK |
| santa-rita frame Inatel | wordmark Inatel + ternos (menos grave) | SPOILER-RISK leve |

Recorte que esconda a placa de Passa Quatro, ou outro frame da Maria Fumaça, seria a correção. Fora do escopo desta fase.

## 3. Visão das 80 fotos (síntese Grok ×10 + pai)

Trio novo **2026-08-12 — GO / KEEP** (visão-10 + segundo passe + inspeção do pai):

| cidade | par | nota |
| --- | --- | --- |
| Cruzília | CINE + Traituba | “CINE” sobrevive no terço esquerdo; sem branding CRUZÍLIA |
| Capitólio | cânion na água ≠ mirante | flare no frame 0; não são dois paredões iguais |
| Passos | Fórum + aéreo da praça | `FORUM` não nomeia a cidade; o aéreo sozinho é genérico |

P1 histórico **confirmado nos pixels** (não trocado):

| cidade | problema |
| --- | --- |
| Extrema | duas vistas da Cachoeira do Salto |
| Campanha | portal da catedral + praça de palmeiras do mesmo conjunto |
| Maria da Fé | fachada da igreja + rua que sobe para a mesma igreja |
| Alfenas | matriz + skyline; sem UNIFAL e sem Furnas |

Outros KEEP fortes: Aiuruoca, Lambari, Monte Sião, São Lourenço, Três Corações, Piranguinho, Cambuquira, Andradas, Baependi, Gonçalves.

Direitos: **80/80** PD/CC0/CC BY/CC BY-SA. Nenhum NC/ND/ARR.

## 4. Textos já reescritos (autorizado nesta rodada)

Só onde a revisão de texto foi clara e não inventou fato.

`classic_rounds.json`:

- **Santa Rita** — `dica1` não diz mais “Vale do Sapucaí” (vazava o nome).
- **Três Pontas** — `dica1` agora dá contexto cafeeiro + serra.
- **Extrema** — saiu o folheto de “turismo de aventura”; entrou a divisa com SP.
- **Gonçalves** — cachoeiras nomeadas (Sete Quedas / Simão / Retiro); opção Caxambu trocada por Camanducaia.
- **Monte Sião** — “cerâmica” → **porcelana** azul e branca (prefeitura + ipatrimônio).

14 falas da estrada em `city-rare-lines.ts` (varginha, itajubá, elói, pouso alegre, extrema, passa quatro, maria da fé, andradas, carmo, piranguinho, guapé, cruzília, capitólio, passos).

Luna max (`facts-batch-b.md`, cidades 21–40) concordou com Monte Sião/porcelana e ainda pediu ajustes aplicados agora:

- Aiuruoca — saiu o superlativo “mais marcantes”
- Passos — saiu “polo urbano”; ficou fórum + Praça do Rosário
- Cristina — dica 2 não diz mais “o nome Cristina”
- Carrancas — saiu a quantidade “dezenas”
- Três Corações — “Museu Terra do Rei” → **Casa Rei Pelé** (MuseusBR)

Cambuquira ficou KEEP: Luna não achou fonte do Theatro no tempo da busca, mas o marco existe no par fotográfico. Não apaguei.

Luna max (`facts-batch-a.md`, cidades 1–20): 13 KEEP, 7 REWRITE, 0 BLOCKED-FACTS. Aplicado agora:

- Elói Mendes — Matriz do Divino Espírito Santo (portal estadual) + Cristo
- Pouso Alegre — saiu “mais urbana”; Theatro + Catedral + Praça Senador José Bento
- Lavras — UFLA + Igreja do Rosário, sem metalinguagem
- Machado — dica 1 sem “entre Lavras, Varginha e Alfenas” (não confirmado). O santuário **existe** em Machado; a foto live continua sendo a de Brazlândia

Extrema e Gonçalves já tinham reescrita Grok mais concreta; não voltei ao texto mais genérico da Luna.

## 5. Cidades novas — Gate A

Critério da skill: preferir BLOCKED a forçar 6. Nenhuma entra no catálogo sem o teu sim.

| cidade | status | motivo |
| --- | --- | --- |
| São João Batista do Glória | **Luna READY · Grok DOWNGRADE · fix BLOCKED-PHOTOS** | matriz 10; sem segundo marco. `fix-gloria.md` |
| Muzambinho | **Luna REJECTED-OVERLAP · Grok 2ª opinião BLOCKED-PHOTOS** | Os dois recusam o par. Status mais honesto: falta segundo quadro, não morte editorial. `luna-blocked-second-look.md` |
| Delfinópolis | **Luna BLOCKED-PHOTOS · Grok 2ª opinião AGREE-BLOCK** | Grok retirou o READY antigo. Portal fica como keep; Wilkins/lago não fecha o município |
| Fama | **Luna READY · Grok DOWNGRADE · fix KEEP REJECTED-OVERLAP** | Caçada nova: Commons sem Passarela/porto/sede pós-cheia; Flickr da sede é ARR. `fix-fama.md` |
| Piumhi | **Luna READY · Grok DOWNGRADE · fix BLOCKED-PHOTOS** | monumento pandemia 9 não fecha par; Belinha 7. Região caveat OK. `fix-piumhi-alpinopolis.md` |
| Alpinópolis | **Luna READY · Grok DOWNGRADE · fix BLOCKED-PHOTOS** | sem réplica ≥1290; par Ventania continua morto |
| Jacutinga | **BLOCKED-PHOTOS** | feira 1130×780 e estação 800×508; sem original novo |
| São Sebastião do Paraíso | **BLOCKED-PHOTOS** | cafézal + horizonte sem marco urbano aberto |
| Natércia | **Luna READY · Grok 2ª opinião KEEP-READY** | matriz + árvore do Atirado; reescrever dica2 (árvore sem fonte municipal) |
| São Gonçalo do Sapucaí | **Luna READY · Grok 2ª opinião KEEP-READY** | festa/congada 2011 é o que salva; owner precisa aceitar o flash |
| Carmo do Rio Claro | **BLOCKED-PHOTOS** | lote C: matriz forte; segunda vira Furnas/rua genérica |
| Nova Resende | **Luna READY · Grok DOWNGRADE · fix REJECTED-OVERLAP** | a matriz real foi baixada (Panoramio 9); par igreja+Cachoeira da Usina = Baependi. `fix-nova-resende.md` |
| Areado | **Luna READY · Grok DOWNGRADE · fix BLOCKED-PHOTOS** | caçada GPS: água em Areado existe (trapiche/rancho/aguapé) mas todas 6/10; sem sede/rampa. `fix-areado.md` |
| Conceição do Rio Verde | **BLOCKED-PHOTOS** | lote E: sem segundo marco aberto |
| Senador José Bento | **Luna READY · Grok DOWNGRADE · fix BLOCKED-PHOTOS** | Pedra do Mirante 049 é keep; sem segundo da sede. `fix-sjb-pocofundo.md` |
| Poço Fundo | **Luna BLOCKED (sem reserva) · Grok fix READY-FOR-OWNER-REVIEW** | Cachoeira Grande + sede 2022 + árvore da avenida |
| Bom Repouso | **Grok + Luna YM + Luna YH KEEP-READY** | estátua + matriz 2025. `luna-review-grok-unlocks.md` |
| Botelhos | **Luna READY · Luna xhigh review KEEP-READY** | coreto + fórum |
| Santa Rita de Caldas | **Luna READY · Luna xhigh review REJECTED-OVERLAP** | cajarana+serra sem dimensão urbana |
| Campestre | **BLOCKED-PHOTOS** | lote W: panorama/céu/rio genéricos |
| Itapeva (MG) | **Grok/YM KEEP · Luna YH DOWNGRADE-BLOCKED-PHOTOS** | reserva árvore seca = especificidade 0 |
| Alterosa | **Grok/YM KEEP · Luna YH DOWNGRADE-BLOCKED-PHOTOS** | par ok isolado; falta reserva sem Furnas |
| Guaranésia | **Grok + Luna YM + Luna YH KEEP-READY** | torre Santa Bárbara + Fazenda Correnteza |
| Piranguçu | **Luna READY · Luna xhigh review BLOCKED-PHOTOS** | Pedra ok; UHE some no mobile |
| Alagoa | **Luna READY · Luna xhigh review BLOCKED-PHOTOS** | pico genérico; sede escura |
| Pedralva | **BLOCKED-PHOTOS** | lote P: três fotos fortes do mesmo Pedrão |
| Monte Santo de Minas | **Luna READY · Luna xhigh review REJECTED-OVERLAP** | matriz+Cachoeirinha |
| Delfim Moreira | **Luna READY · Luna xhigh review BLOCKED-PHOTOS** | crop da Fábrica perde a fachada; cachoeira genérica |
| Sapucaí-Mirim | **BLOCKED-PHOTOS** | lote O: igreja + morro; fronteira MG–SP com risco de placa |
| Marmelópolis | **BLOCKED-PHOTOS** | lote O: só Mantiqueira genérica / Pico dos Marins |
| Bocaina de Minas | **Luna READY · Luna xhigh review REJECTED-OVERLAP** | igreja+cachoeira |
| Andrelândia | **Grok/YM KEEP · Luna YH DOWNGRADE-BLOCKED-PHOTOS** | placa ANDRELÂNDIA na matriz; igreja+igreja |
| Bom Jardim de Minas | **BLOCKED-FACTS** | lote V: IBGE/SEMAD = Sul/Sudoeste; plano municipal = Zona da Mata |
| Soledade de Minas | **Luna READY · Luna xhigh review BLOCKED-PHOTOS** | Trem forte; Rio Verde genérico/suave |
| Pouso Alto | **Luna READY · Luna xhigh review BLOCKED-PHOTOS** | Solar forte; Pico do Rachado genérico. `luna-review-ready-b.md` |
| Jesuânia | **BLOCKED-PHOTOS** | lote Q: lixo no rio, letreiro JESUÂNIA, originais abaixo do crop |
| Paraguaçu | **Luna READY · Luna xhigh review KEEP-READY** | Avião Monumento + Matriz. `luna-review-ready-a.md` |
| Campos Gerais | **Luna READY · Luna xhigh review REJECTED-OVERLAP** | Cristo = Elói Mendes; “ponte” no crop não lê ponte |
| São Bento Abade | **BLOCKED-RIGHTS** | lote S: sem foto aberta; pedra/quartzo evitada de propósito |
| Conceição dos Ouros | **Luna READY · Luna xhigh review KEEP-READY** | Cruzeiro + polvilho. `luna-review-ready-b.md` |
| Ibiraci | **Luna READY · Luna xhigh review KEEP-READY** | matriz + barragem Peixoto. `luna-review-ready-b.md` |
| Cássia | **BLOCKED-PHOTOS** | lote U: só a mesma igreja de Santa Rita; santuário novo sem foto aberta |
| São José da Barra | **REJECTED-OVERLAP** | lote U: usina/Furnas já cobertos por Capitólio/Guapé |
| Cabo Verde | **BLOCKED-PHOTOS** | lote F: matriz ok, sem segundo quadro forte de café |
| Ilicínea | **BLOCKED-PHOTOS** | lote F: Commons vazio; Flickr ARR |
| Boa Esperança | **REJECTED-OVERLAP** | lote F: serra + Furnas repete Capitólio/Guapé/Fama |

**Não integrar nenhuma cidade nova neste passo.**

## 5.1 Onda Codex em voo (2026-08-12, Luna xhigh + fast)

12 `codex exec` paralelos, modelo `gpt-5.6-luna`, `model_reasoning_effort=xhigh`, `service_tier=fast`. Zero Grok nesta rodada. Só pesquisa em `research/_luna_scan/`; catálogo live intacto.

| lote | cidades / tarefa | relatório |
| --- | --- | --- |
| C | Carmo do Rio Claro, Natércia, São Gonçalo do Sapucaí | `new-cities-c.md` — **DONE: 2 READY** |
| D | reabrir Jacutinga, São Sebastião do Paraíso, Delfinópolis | `new-cities-d.md` — **DONE, ainda 3× BLOCKED-PHOTOS** |
| E | Nova Resende, Areado, Conceição do Rio Verde | `new-cities-e.md` — **DONE: 2 READY** |
| F | Cabo Verde, Ilicínea, Boa Esperança | `new-cities-f.md` — **DONE, 0 READY** |
| G | Campo Belo, Coqueiral, Inconfidentes | `new-cities-g.md` — **DONE, 0 READY** |
| H | Poço Fundo, Careaçu, Pimenta | `new-cities-h.md` — **DONE, 0 READY** |
| I | Heliodora, Consolação, Córrego do Bom Jesus | `new-cities-i.md` — **DONE, 0 READY** |
| J | Turvolândia, Espírito Santo do Dourado, Senador Amaral | `new-cities-j.md` — **DONE, 0 READY** |
| K | Albertina, Wenceslau Braz, Paraisópolis | `new-cities-k.md` — **DONE, 0 READY** |
| L | Ibitiúra de Minas, Ipuiúna, Senador José Bento | `new-cities-l.md` — **DONE: 1 READY (SJB)** |
| Machado | substituto aberto do frame 0 (não a ponte) | `machado-p0-reopen.md` — **DONE, ainda BLOCKED-PHOTOS** |
| P1 | crops de avaliação Extrema matriz + Campanha 318 | `p1-eval-crops.md` — **DONE** |

## 5.2 Onda Codex seguinte (2026-08-12, Luna xhigh + fast)

12 `codex exec` novos, zero Grok. 36 municípios IBGE Sul/Sudoeste ainda não escaneados. Só `research/_luna_scan/`. Sem integração.

| lote | cidades | relatório |
| --- | --- | --- |
| M | Caldas, Cambuí, Bom Repouso | `new-cities-m.md` — **DONE, 0 READY**; Grok fix: **Bom Repouso par aberto 2025** (`fix-mx-borda-rights.md`) |
| N | Estiva, Borda da Mata, Itapeva | `new-cities-n.md` — **DONE, 0 READY**; Grok fix: **Itapeva READY** (reserva árvore seca) |
| O | Sapucaí-Mirim, Delfim Moreira, Marmelópolis | `new-cities-o.md` — **DONE: 1 READY (Delfim Moreira)** |
| P | Pedralva, Piranguçu, Alagoa | `new-cities-p.md` — **DONE: 2 READY (Piranguçu, Alagoa)** |
| Q | Soledade de Minas, Pouso Alto, Jesuânia | `new-cities-q.md` — **DONE: 2 READY** |
| R | Conceição dos Ouros, Cachoeira de Minas, São Sebastião da Bela Vista | `new-cities-r.md` — **DONE: 1 READY (Conceição dos Ouros)** |
| S | Paraguaçu, Campos Gerais, São Bento Abade | `new-cities-s.md` — **DONE: 2 READY (Paraguaçu; Campos Gerais com ressalva)** |
| T | Alterosa, Guaranésia, Monte Santo de Minas | `new-cities-t.md` — **DONE: 1 READY**; Grok fix: **Alterosa + Guaranésia READY** |
| U | Cássia, Ibiraci, São José da Barra | `new-cities-u.md` — **DONE: 1 READY (Ibiraci)** |
| V | Andrelândia, Bocaina de Minas, Bom Jardim de Minas | `new-cities-v.md` — **DONE: 1 READY (Bocaina)** |
| W | Botelhos, Campestre, Santa Rita de Caldas | `new-cities-w.md` — **DONE: 2 READY** (processo ainda encerrando) |
| X | Nepomuceno, Luminárias, Ijaci | `new-cities-x.md` — **DONE, 0 READY (3× BLOCKED-FACTS Campo das Vertentes)** |

## 5.3 Onda Luna xhigh sem fast (2026-08-12)

| lote | tarefa | relatório |
| --- | --- | --- |
| YH | review pares Grok-unlocked | `luna-review-grok-unlocks.md` |
| YI | review READY Luna fortes | `luna-review-ready-a.md` |
| YJ | review READY Luna frágeis | `luna-review-ready-b.md` — **DONE: 2 KEEP (Conceição dos Ouros, Ibiraci)** |
| YK | bloqueios próximos | `luna-blocks-closest.md` |
| YL | novas: Carmo da Cachoeira, Monsenhor Paulo, Campo do Meio | `new-cities-y.md` — **DONE, 0 READY** |
| YM | novas: Monte Belo, Conceição da Aparecida, Itaú de Minas | `new-cities-z.md` |

P1 (Luna xhigh+fast, ~338 s): crops prontos em `research/_luna_scan/p1-alts/crops/`. Sem swap live.

- Extrema Aquila (matriz + praça) **10/10**, mobile ok. Dantadd backup 7/10 (fachada sem praça).
- Campanha Sturm 318 (Vital Brazil) **10/10**. Casarão azul 064 = 9/10, não é a Casa Vital Brazil.
- Crop math e contact sheets no relatório. Catálogo intacto.

## 6. O que o owner precisa decidir

1. **Machado P0** — segunda varredura Luna (Commons + Flickr CC + instituições) **continua BLOCKED-PHOTOS**. Relatório: `research/_luna_scan/machado-p0-reopen.md`. Os dois CC BY 2.0 do Flickr falharam: cartaz 621×438 e interior de igreja 1280×960 sem prova de Machado. Campus/matriz/santuário reais existem nas páginas institucionais, mas sem licença aberta. Sem segundo recorte da ponte.
2. **Spoilers** — Passa Quatro e Itajubá: recortar a placa ou trocar frame (lote de fotos).
3. **P1** — busca Commons em `research/_grok_review/p1-photo-alts.md`:
   - Extrema **GO**: um Salto + Matriz Santa Rita (Aquila Leite Mendes, CC BY-SA 4.0, 3072×4096)
   - Campanha **GO sem a casa**: estátua de Vital Brazil (Sturm 318) ou casarão azul 064. Casa Vital Brazil não está no Commons
   - Maria da Fé **NO**: estação 1733×975; oliveiras 800×600 / vídeo
   - Alfenas **NO**: sem UNIFAL; Furnas nomeado só em 960×720 / 800×600
4. **Cidades novas** — os dois modelos não fecharam o mesmo GO. Luna A: Glória READY, Delfinópolis BLOCKED, Muzambinho REJECTED. Luna B: Fama/Piumhi/Alpinópolis READY (Grok recusou as três). Sem integração até você escolher.

Relatórios brutos: `research/_grok_review/` e `research/_luna_scan/`.
