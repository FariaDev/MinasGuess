# Revisão editorial — primeiras 17 cidades do Clássico

Data: 2026-09-07  
Escopo: índices 0–16 de `source/files/classic_rounds.json`, os registros correspondentes de `source/assets/city_images/sources.json` e as 17 entradas correspondentes de `src/content/city-rare-lines.ts`.  
Método: leitura dos textos e rótulos de imagem, conferência de nomes e atrativos em páginas institucionais/municipais e verificação de risco editorial (spoiler, exagero, tom, precisão e consistência). Nenhum arquivo de fonte ou conteúdo foi alterado.

## Prioridades

### P1 — corrigir antes de publicar conteúdo novamente

1. `source/assets/city_images/sources.json:125-147`, `extrema-2`: o landmark está como **“Parque Estadual da Cachoeira do Salto”**. A Prefeitura chama o local de **Parque Municipal Cachoeira do Salto**; a página oficial descreve a queda formada pelo rio Corumbá e o parque municipal. Proposta exata: `"landmark": "Parque Municipal da Cachoeira do Salto"` e revisar o `title` para o título original da imagem se ele também usar “Estadual”. Evidência: [Prefeitura de Extrema — Parque Municipal Cachoeira do Salto](https://rodeio.extrema.mg.gov.br/).
2. `source/files/classic_rounds.json:221-261`, Elói Mendes: a curiosidade afirma que a Igreja Matriz é “protegida como patrimônio municipal”, mas não encontrei confirmação institucional suficiente nesta rodada. Proposta segura: remover a alegação de proteção: `"curiosidade": "Elói Mendes reúne a Igreja Matriz do Divino Espírito Santo e o monumento do Cristo na paisagem urbana."` Se o município fornecer ato/listagem patrimonial, a frase pode voltar com a referência exata.

### P2 — corrigir na próxima edição

3. `source/files/classic_rounds.json:440-483` e `sources.json:300-344`, Machado: “lago artificial inaugurado em 1981” aparece na curiosidade e no `notes`, mas a fonte vinculada é um arquivo próprio (`Prainha.png`/README), não uma publicação oficial que sustente a data. Proposta: até obter documento municipal, trocar para `"A Prainha de Machado é um ponto de lazer à beira do lago artificial; a Ponte do Rio Sapucaí completa os cartões-postais locais."` e `"Aerial of the artificial lake at Prainha de Machado; year not asserted."` A página de contratação municipal confirma o uso do local como “Lago Artificial – Prainha”, mas não a data: [Prefeitura de Machado — edital](https://transparencia.machado.mg.gov.br/abrir_arquivo.aspx/Dispensa_Eletronica_4_2024_Aviso_de_Dispensa_003_2024?arquivo=%7BE7DC8BDC-A22A-EDC1-8AD4-3A83-C4C7CCDBB2CC%7D.pdf&cdLicitacaoArquivo=82255&cdLocal=3).
4. `source/files/classic_rounds.json:656-699` e `sources.json:771-792`, Baependi: o uso corrente em fontes turísticas e na documentação estadual é **Itaúna**, enquanto o título Commons cadastrado está “Itaúnas”. Proposta editorial: usar `Cachoeira de Itaúna` em `experiences`, landmark e curiosidade; preservar o título original somente no campo bibliográfico da fonte. Evidência: [guia da Secretaria de Turismo de Minas Gerais](https://www.secult.mg.gov.br/images/stories/migracao/turismo/noticias/2016/guia-minas-gerais-portugues.pdf) e [roteiro oficial Minas Gerais — Cachoeiras Caldeirão e Itaúna](https://www.minasgerais.com.br/pt/roteiros/cachoeiras-caldeirao-e-itauna).
5. `source/files/classic_rounds.json:484-526`, São Thomé das Letras: `Casa da Pirâmide` e `Pirâmide de São Thomé das Letras` são duas pistas quase redundantes do mesmo conjunto visual e tornam a resposta excessivamente fácil. Proposta: manter a Casa da Pirâmide como pista específica e trocar a segunda experiência para `"Visitar o Parque Municipal Antônio Rosa e seus mirantes"`; a dica pode ficar `"Casa da Pirâmide, Parque Antônio Rosa e paisagens de quartzito apontam para São Thomé das Letras."` A Prefeitura lista Pirâmide, Parque Antônio Rosa e Casa da Pirâmide entre os atrativos: [Turismo de São Thomé das Letras](https://saotomedasletras.mg.gov.br/turismo/).

## Checklist por cidade

Cada item abaixo foi lido nos três lugares do escopo: rodada, rótulos/observações das imagens e linha rara. “OK” significa que não há correção factual obrigatória identificada; propostas de linguagem são opcionais e exatas.

0. **Santa Rita do Sapucaí** — OK. Inatel, Vale da Eletrônica e Santuário são pistas coerentes. “Vida universitária” é impreciso para o Inatel, que é instituto de ensino/pesquisa; proposta opcional: trocar a primeira dica para `"Observe uma cidade do Sul de Minas que reúne um santuário histórico e ensino tecnológico."` A sede do Inatel e o vínculo com o Vale da Eletrônica são confirmados pelo [Inatel](https://inatel.br/noticias/sala-de-imprensa) e pela [notícia institucional sobre o ecossistema local](https://inatel.br/noticias/inatel-e-tsx-invest-assinam-acordo-para-impulsionar-economia-de-santa-rita-do-sapucai). A linha rara `No Vale da Eletrônica até o vento parece carregar Wi‑Fi.` é claramente metafórica e adequada ao tom.

1. **Varginha** — OK, com precisão recomendada. A Prefeitura identifica a Nave do ET no centro e a Estação Ferroviária como atrativos; a nave é um reservatório de água em formato de nave/OVNI, não uma nave literal ([Portal do Turismo de Varginha](https://turismo.varginha.mg.gov.br/informacoes-sobre-varginha/), [dossiê municipal do Caso ET](https://turismo.varginha.mg.gov.br/wp-content/uploads/2024/05/DOSSIE-DE-REGISTRO-CASO-ET-DE-VARGINHA.pdf)). Proposta opcional de curiosidade: `Varginha vai além do ET: a antiga estação e o reservatório em formato de nave misturam memória ferroviária e cultura pop local.` A linha rara funciona.

2. **Poços de Caldas** — OK. Parque José Affonso Junqueira, Praça Pedro Sanches, Palace Casino, teleférico e águas termais são confirmados pela página oficial de atrativos ([Prefeitura de Poços de Caldas](https://pocosdecaldas.mg.gov.br/turismo/pontos-turisticos/)). Manter grafia com “Affonso” nos textos do jogo; não normalizar para “Afonso” apenas porque há páginas municipais com as duas grafias. A linha rara é promocional, mas não faz alegação problemática.

3. **Três Pontas** — OK, sem spoiler além do nível já assumido pelas dicas do Clássico. A associação “Terra do Padre Victor” aparece em documentos oficiais municipais; a Serra e a Matriz também são nomes de imagem consistentes. Proposta opcional para reduzir tom assertivo: trocar `"fecham a resposta"` por `"ajudam a identificar Três Pontas."` A linha rara é jogo de palavras aceitável.

4. **Itajubá** — OK. A UNIFEI e sua história de formação em engenharia são confirmadas pela [página oficial de história da UNIFEI](https://unifei.edu.br/institucional/historia/), inclusive o Prédio Central como marco institucional ([tombamento do Prédio Central](https://unifei.edu.br/predio-central-da-unifei-e-tombado-como-patrimonio-historico-de-itajuba/)). “Pedra Aguda” aparece nas pistas e no recorte de imagem, mas não encontrei nesta rodada página oficial municipal suficiente para citar altitude/local exatos; manter apenas como nome de marco, sem qualificar mais. Linha rara OK.

5. **Elói Mendes** — P1 conforme acima. Os nomes Igreja Matriz e Cristo são coerentes com os dois registros de imagem; remover apenas a proteção patrimonial não documentada. A dica `"Cristo visível na paisagem"` não entrega o nome antes da segunda pista e está boa. Linha rara `O Cristo da entrada...` deve ser mantida somente se “na entrada” for conferido no enquadramento/localização; proposta neutra se necessário: `O Cristo na paisagem não precisa de placa.`

6. **Pouso Alegre** — OK. Theatro Municipal, Catedral e Praça Senador José Bento formam um conjunto urbano coerente; a imagem secundária está rotulada “Catedral / centro urbano”, portanto não afirmar que o enquadramento mostra a praça. Proposta exata para a experiência, caso o produto queira alinhar texto e fonte visual: `"Visitar a Catedral e observar o centro urbano"`. Linha rara OK.

7. **Caxambu** — OK. Parque, fontes minerais e alamedas são confirmados pela [Prefeitura/Portal de Turismo de Caxambu](https://www.turismo.caxambu.mg.gov.br/pagina/10/parque-das-aguas) e pelo [IEPHA-MG](https://www.iepha.mg.gov.br/index.php/programas-e-acoes/patrimonio-cultural-protegido/bens-tombados/details/1/76/bens-tombados-conjunto-paisag%C3%ADstico-e-arquitet%C3%B4nico-do-parque-das-%C3%A1guas-de-caxambu). “Turismo de saúde” é compreensível, mas pode soar como promessa clínica; proposta mais neutra: `"turismo termal"`. Linha rara OK.

8. **Itamonte** — OK com uma incerteza localizada. Igreja Matriz e Pedra do Picu estão corretamente nomeadas nos registros de imagem; “Itatiaia” na dica é referência regional, não afirmar que o atrativo fica no município. Proposta para evitar ambiguidade: `"Mantiqueira, Pedra do Picu e Igreja Matriz apontam para Itamonte."` Não localizei nesta rodada uma página oficial municipal robusta sobre Pedra do Picu; manter o nome sem altitude, distância ou superlativos. Linha rara OK.

9. **Lavras** — OK. A UFLA confirma sua sede em Lavras e a trajetória institucional ([história oficial da UFLA](https://ufla.br/acesso-a-informacao/10-institucional/sobre-a-ufla/1-historia)); a Igreja do Rosário é documentada em repositório institucional da universidade ([estudo sobre a Igreja do Rosário](https://sip.prg.ufla.br/publico/trabalhos_conclusao_curso/acessar_tcc_por_curso/engenharia_civil/index.php?dados=20211201711139)). “Marco protegido” não deve ser usado como afirmação de tombamento sem número do ato; proposta: `"com a Igreja de Nossa Senhora do Rosário como marco histórico do centro."` Linha rara OK.

10. **Machado** — P2 conforme acima. “Tradição cafeeira” é contextual e não problemática; “lago artificial” é confirmado, enquanto o ano de 1981 permanece sem evidência oficial localizada. Linha rara `Na Prainha o lago é doce...` é coloquial, mas “doce” pode ser lido como afirmação de qualidade da água; proposta: `Na Prainha o lago abre a paisagem; a ponte fecha o cartão-postal.`

11. **São Thomé das Letras** — P2 conforme acima. “Clima místico” é linguagem turística respaldada pelo próprio portal municipal, mas “Casa da Pirâmide” + “Pirâmide” repete a pista. A linha rara é segura e não entrega um nome interno adicional.

12. **Extrema** — P1 no rótulo da imagem. A rodada está correta ao dizer “na divisa com São Paulo” e ao citar a Cachoeira do Salto; a Prefeitura chama o equipamento de Parque Municipal e descreve queda aproximada de 50 m ([portal municipal de turismo](https://rodeio.extrema.mg.gov.br/)). Proposta de linha rara, se quiser precisão: `Na divisa, o salto fala mais alto que a placa.` (a menção a “placa de São Paulo” é uma imagem poética, não necessária).

13. **Gonçalves** — OK, mas os nomes “Sete Quedas, do Simão e do Retiro” não aparecem nos registros de imagem nem foram confirmados em página oficial municipal durante a busca. Proposta conservadora: `Gonçalves é um município pequeno da Mantiqueira, de estradas rurais, cachoeiras e paisagens serranas.` Isso elimina uma enumeração não necessária e preserva a pista. Linha rara é atmosférica e adequada.

14. **Passa Quatro** — OK. Trem turístico, estação, Túnel da Mantiqueira e divisa são confirmados pela [página oficial “Onde ir”](https://www.passaquatro.mg.gov.br/onde-ir/amagcimag2025) e pelo [tombamento municipal/estadual do túnel](https://www.passaquatro.mg.gov.br/tombamento/). “Locomotiva 332” é identificador da fonte visual e deve permanecer apenas se o número estiver confirmado na ficha operacional da ABPF; caso contrário, proposta neutra: `Conhecer a locomotiva histórica`. Linha rara OK.

15. **Baependi** — P2 de grafia. Santuário/Nhá Chica estão confirmados pelo inventário municipal e pela Prefeitura ([inventário patrimonial](https://www.baependi.mg.gov.br/site/download/patrimonio_historico/Baependi_Divulgacao.pdf), [Alameda Nhá Chica](https://www.baependi.mg.gov.br/site/alameda-nha-chica-e-inaugurada-em-baependi/)). Corrigir “Itaúnas” para “Itaúna” no texto editorial; conservar o título original do Commons como metadado de fonte. Linha rara é poética e não factual.

16. **Maria da Fé** — OK com uma incerteza menor. Igreja Nossa Senhora de Lourdes, Rua da Igreja Matriz e olivicultura são pistas plausíveis e coerentes com os assets; não encontrei, nesta rodada, página oficial municipal suficiente para quantificar altitude, frio ou “tradição” das oliveiras. Não acrescentar números, pioneirismo ou superlativos. Proposta de linha rara mais neutra, caso se deseje evitar sinestesia factual: `Na matriz, o vento já chega com a serra.`

## `src/content/city-rare-lines.ts`

As 17 entradas foram lidas. Não há spoiler estrutural grave: são linhas de atmosfera, não respostas. Recomendações pontuais:

- Manter: Santa Rita, Varginha, Poços, Três Pontas, Itajubá, Pouso Alegre, Caxambu, Itamonte, Lavras, São Thomé, Gonçalves, Passa Quatro e Baependi.
- Reescrever por precisão/neutralidade: Elói Mendes → `O Cristo na paisagem não precisa de placa.`; Machado → `Na Prainha o lago abre a paisagem; a ponte fecha o cartão-postal.`; Extrema → `Na divisa, o salto fala mais alto que a placa.`; Maria da Fé → `Na matriz, o vento já chega com a serra.`

## Resultado da revisão

- 17/17 cidades conferidas.
- 17/17 linhas raras conferidas.
- 34/34 registros de imagem correspondentes conferidos por cidade, landmark, título, URL e observação.
- 1 erro factual confirmado: “Parque Estadual” → “Parque Municipal” em Extrema.
- 2 alegações a documentar ou retirar: proteção patrimonial de Elói Mendes e ano de 1981 da Prainha de Machado.
- 1 normalização recomendada: “Cachoeira de Itaúnas” → “Cachoeira de Itaúna” no texto editorial de Baependi.
- Nenhuma mudança visual, de feature, de imagem ou de arquivo gerado foi feita.
