# Protocolo de validação humana

Este roteiro organiza **uma rodada única** de validação humana que fecha as
issues #1 (playtest), #2 (aparelhos/navegadores reais) e #6 (share, ranking e
Coleção pós-reload). Ele é complementar ao `qa:local`: não substitui os testes
automatizados e não marca nenhuma etapa como concluída antes da observação no
aparelho.

## Antes de começar

- Confirmar o build publicado na `RELEASE_CHECKLIST.md` (seção “Última
  publicação verificada”): commit, Version ID do Worker e fingerprint do
  Service Worker. A rodada roda contra o build publicado em
  **https://minasguess.com.br** (o hostname legado redireciona em 301).
- Para notas internas sem publicar, `npm run dev` serve as mesmas telas.
- Registrar na primeira linha do quadro de registro qual build foi observado.

## Amostra e preparo

- Observar 5–8 pessoas, incluindo pessoas que ainda não conhecem o jogo
  (issue #1).
- Quando houver aparelhos: pelo menos um iPhone com Safari e um Android com
  Chrome, além de Safari real no macOS (issue #2).
- Usar um perfil de teste sem progresso anterior; uma nova aba sozinha não
  limpa o progresso. Não apagar dados pessoais para realizar o teste. Anotar
  aparelho, navegador, tamanho aproximado da tela e se a rede estava normal ou
  restrita.
- Pedir que a pessoa pense em voz alta, sem ensinar o caminho antes do primeiro
  erro. Intervir apenas se ela ficar bloqueada por mais de um minuto.
- Não registrar nome, áudio ou imagem da pessoa; anotar somente observações do
  produto.

## Roteiro de 10–15 minutos (issue #1)

1. Na Home, pedir que a pessoa comece por “Jogar agora”, que abre **Modos**.
   Registrar se ela entende que há quatro modos e, no Clássico, se a ficha
   deixa claro o número de paradas (seis) e o tempo por parada.
2. Na primeira parada do Clássico, observar se ela encontra a segunda
   fotografia (troca de pistas), o ampliar/imagem em tela cheia e, sem dica,
   um Fetimon escondido. Anotar se achou o Fetimon sem ajuda.
3. Pedir que use uma dica. Registrar se entende o custo (−25 pontos), se
   consegue ler a folha de dica e fechá-la sem perder a rodada (Escape, × ou
   toque fora).
4. Responder uma rodada e observar se o retorno declara explicitamente
   “Acertou”, “Errou” ou “Tempo esgotado”, e se a escolha e a resposta correta
   aparecem quando necessário.
5. Na transição turística “entre-paradas”, não orientar o próximo passo.
   Registrar se a pessoa encontra a ação explícita para seguir para a próxima
   parada e se entende motivo da visita, intenção de viagem e link oficial.
6. Concluir a partida. Na jornada do Pablo, registrar se o toque/clique ou
   Enter avança, se descobre a aceleração do segundo toque e se “Pular
   animação” leva direto ao Carimbo.
7. No Carimbo, abrir uma cidade acertada, entrar no Caderno e voltar. Registrar
   se o retorno preserva o contexto e se a pessoa entende o que ficou
   desbloqueado. Repetir em uma cidade errada: deve abrir “Anotação de
   passagem”, sem carimbo, sem Caderno e sem compartilhamento.
8. Repetir uma interação deliberadamente rápida (toque duplo, toque em uma
   área próxima ou clique repetido) e anotar qualquer hesitação, mistap ou
   ação inesperada.

## Bloco de aparelhos e navegadores reais (issue #2)

Rodar em Safari real no macOS e, quando houver aparelho, no iPhone/Safari e no
Android/Chrome. Marcar cada linha por aparelho:

- [ ] safe areas e barras do navegador não cobrem ações;
- [ ] sem zoom involuntário ao tocar controles;
- [ ] áudio começa somente depois da primeira interação;
- [ ] troca de pistas e visualizador respondem a toque, pinça e arraste;
- [ ] teclado não é necessário para concluir uma partida;
- [ ] Clássico e Desafio chegam ao resultado;
- [ ] transição turística e folha de dica abrem e fecham por toque;
- [ ] Créditos e Coleção abrem, e recarregar mantém o ranking local;
- [ ] “Preparar partida offline” conclui o preparo e a partida roda com a rede
      cortada.

## Bloco de compartilhamento e persistência (issue #6)

Depois de uma partida completa no build publicado:

- [ ] o texto do share da **partida** traz o título de desempenho e o arquivo
      não leva `url` (uma imagem só no WhatsApp);
- [ ] o status “copiado/compartilhado” some sozinho em ~3 s;
- [ ] no Caderno de uma cidade descoberta, “Compartilhar carimbo” nomeia
      **essa** cidade; carimbo bloqueado continua sem nome e sem Caderno;
- [ ] colar um share de cada tipo no WhatsApp (ou outro app) uma vez;
- [ ] o ranking local aparece e reaparece depois de F5;
- [ ] a Coleção mostra carimbos, Fetimons, segredos e conquistas coerentes com
      a partida jogada;
- [ ] “Seus dados” exporta o `.json` e restaura uma cópia menor substituindo o
      progresso visível;
- [ ] `?screen=result` sem snapshot real volta à Home (não grava ranking
      falso nem fica em “Registrando…”).

## Registro em branco

| Sessão | Build | Aparelho / navegador | Rede | Modos e paradas | Segunda foto / Fetimon | Dica | Retorno da resposta | Transição turística | Resultado / Caderno | Share | Coleção / recarga | Hesitações ou mistaps | Severidade |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 3 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 4 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 5 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 6 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 7 |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 8 |  |  |  |  |  |  |  |  |  |  |  |  |  |

## Critério de encaminhamento

Classificar como bloqueador qualquer falha que impeça começar, responder,
seguir para a próxima parada, abrir o Caderno, compartilhar ou retornar sem
perder o estado. Classificar como polimento uma hesitação curta, texto ambíguo
ou mistap que não interrompa a partida. Reunir ocorrências repetidas por sessão
antes de abrir uma correção.

## Como registrar a rodada

- Bugs novos: abrir issues separadas com o template **Bug** (`type:bug`).
- Issue #1: comentário final com o resumo das sessões (OK / blockers).
- Issue #2: notas por dispositivo (Safari macOS, iPhone/Safari, Android/Chrome).
- Issue #6: resultado do bloco de share, ranking e Coleção pós-reload com o
  ambiente usado.
