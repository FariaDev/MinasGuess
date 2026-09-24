# Exposição do MinasGuess

Abra `/?screen=exhibition` e use **Tela cheia** na TV. No desenvolvimento:
`npm run dev -- --host 127.0.0.1`, depois
<http://127.0.0.1:5173/?screen=exhibition>.

A página repete um ciclo de 84 segundos: paisagem (8 s), desafio de Capitólio
(12 s), revelação (9 s), desafio de Varginha (12 s), revelação (9 s), Carimbo
(12 s), carimbos da Coleção (10 s) e convite (12 s). Não precisa de gravação,
som ou interação do público. Quiz, curiosidade e Carimbo usam os mesmos
componentes e CSS do jogo; o Carimbo conta a pontuação com o mesmo pulso e
a explosão do selo. As fotografias usam a maior variante (1280 px). Sem mascote.

**Pausar/Continuar**, setas e segmentos no rodapé controlam a exibição.
Com o foco na página, Espaço pausa e as setas do teclado trocam a cena.
A aba oculta e o foco nos links da cena suspendem o relógio. A preferência
por movimento reduzido inicia em pausa e desliga as animações; Continuar
permite iniciar a sequência explicitamente. A primeira foto aguarda carregar;
falhas de imagem mostram uma mensagem e deixam o ciclo seguir.

`Exhibition.tsx` concentra roteiro, relógio e composição. O catálogo e os
créditos vêm dos carregadores editoriais existentes. A moldura e ficha vêm
do CSS do Quiz, e as letras dos selos usam a mesma regra da Coleção.
`Exhibition.module.css` adapta a escala para a TV usando os tokens do jogo.
Sem mascote, sessão, respostas reais, ranking ou escrita de progresso.
O link Jogar agora abre a seleção de modos real.

A entrada é lazy em `RootApp.tsx`; o código da exposição só é solicitado
nessa URL. O acesso não aparece na navegação pública. As fotografias e fontes
continuam locais ao site; abrir a página pela primeira vez exige o servidor.
Não há garantia de pacote offline da exposição. A URL de produção só passa
a existir após uma publicação autorizada.

Há também o álbum completo da Coleção, com as 50 cidades, os três Fetimons,
os segredos e as conquistas já abertos. Ele reutiliza a tela oficial e não
grava progresso. Abra por um destes caminhos:

- <http://127.0.0.1:5173/colecao>
- <http://127.0.0.1:5173/collection-unlocked>
- <http://127.0.0.1:5173/?screen=collection-unlocked>

A Coleção real do jogador continua em `/?screen=collection`. O loop da TV
não muda.

Teste funcional: `npm run test:e2e -- exhibition.spec.ts --project=desktop-low`.
Os testes cobrem ciclo, pausa, movimento reduzido, teclado, imagem ausente,
isolamento do progresso, entrada no jogo, dimensões e acessibilidade das cenas.
O álbum completo: `npm run test:e2e -- unlocked-collection.spec.ts --project=desktop`.
Antes do evento, confira a distância de leitura e o enquadramento na TV real.
