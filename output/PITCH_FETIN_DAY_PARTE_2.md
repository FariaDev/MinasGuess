# Roteiro final - MinasGuess - FETIN Day Parte 2

## Veredito da revisão

O problema central foi substancialmente resolvido: o MinasGuess não termina mais no acerto, erro e pontuação. A versão oficial publicada já conduz o jogador por fotografia, palpite, descoberta turística, manifestação de interesse e Minha rota.

Estão implementados na versão oficial:

- descoberta turística após resposta certa ou errada;
- motivo para conhecer, tempo ideal, perfis e experiências;
- "Quero conhecer", "Já conheço" e "Agora não";
- persistência das escolhas no dispositivo;
- Minha rota na Coleção;
- cinco rotas temáticas;
- Caderno turístico e link para o portal oficial;
- pergunta final sobre quais paradas entraram nos planos;
- conteúdo turístico estruturado para 50 cidades.

O que ainda precisa ser validado é o negócio: percepção de usuários externos, métricas agregadas e disposição de um parceiro para financiar um piloto. Por isso, digam **"modelo proposto"**, nunca que já existem clientes ou receita.

## Divisão simples - cada pessoa fala uma vez

| Tempo | Pessoa | Responsabilidade |
|---|---|---|
| 0:00-0:50 | Maria Clara | problema, insight e definição do produto |
| 0:50-2:25 | Lucas | demonstração do jogo funcionando |
| 2:25-3:20 | Pablo | evolução do design e diferença para um quiz |
| 3:20-5:00 | Matheus | conteúdo, monetização, estágio atual e encerramento |

## Texto para falar

### Maria Clara - 0:00 a 0:50

> Boa tarde. Nós somos Maria Clara, Lucas, Pablo e Matheus, e este é o MinasGuess. Minas Gerais tem destinos muito diferentes, mas o conteúdo turístico normalmente chega a quem já decidiu viajar e muitas vezes é consumido de forma passiva. A nossa pergunta foi: como despertar a vontade de conhecer um lugar antes mesmo do planejamento? O MinasGuess é um jogo de descoberta turística que transforma curiosidade por Minas Gerais em intenção de viagem. A pessoa tenta reconhecer uma cidade por fotografias reais, mas o palpite é apenas a porta de entrada para uma experiência maior.

### Lucas - 0:50 a 2:25

> Na Home, o jogador pode começar por uma das cinco rotas temáticas: Águas, Serras e cachoeiras, História, Sabores e café ou Furnas.

**[AÇÃO: mostrar as rotas e mudar para uma partida já preparada.]**

> Em cada parada mostramos fotografias reais e quatro alternativas. Vou fazer um palpite.

**[AÇÃO: responder uma cidade.]**

> Mesmo quando a resposta está errada, a interação não termina. O jogo mostra por que aquele destino merece entrar na rota, quanto tempo reservar, quais perfis combinam com ele, três experiências possíveis e um link para o canal oficial de turismo.

**[AÇÃO: apontar os blocos sem ler tudo.]**

> O jogador também pode marcar "Quero conhecer", "Já conheço" ou "Agora não". Vou marcar "Quero conhecer". Essa escolha fica guardada no dispositivo e aparece na Minha rota, mesmo quando a cidade não foi acertada. No resultado, o jogo pergunta novamente quais paradas entraram nos planos. Assim, a pessoa não termina apenas com uma pontuação: termina com lugares que pode querer visitar. O palpite gera atenção, a descoberta cria desejo e a Minha rota registra intenção.

### Pablo - 2:25 a 3:20

> Na primeira versão, a experiência terminava praticamente na resposta e na pontuação. Por isso, o turismo podia parecer apenas um tema visual colocado sobre um quiz. Nós reorganizamos o fluxo inteiro como uma viagem: a partida virou rota, cada rodada virou parada e o resultado mostra a rota percorrida e os próximos planos. Mantivemos a mecânica simples, os quatro modos e a identidade fotográfica, mas conectamos as telas pela mesma linguagem de turismo. A jornada do Pablo depois da partida conduz o jogador pelo mapa até o Carimbo final. O design agora dá continuidade à descoberta, em vez de apenas decorar a pergunta.

### Matheus - 3:20 a 5:00

> Para essa proposta funcionar, não bastava trocar os nomes das telas. Estruturamos conteúdo turístico para as cinquenta cidades do catálogo. Cada cidade possui motivo para conhecer, experiências, perfis de viagem, permanência ideal e acesso ao portal oficial. O jogo usa cem fotografias ativas, com autoria, fonte e licença registradas.
>
> Nosso modelo proposto é B2B2C. Para o jogador, o MinasGuess continua gratuito. O primeiro cliente pretendido seria um município, circuito, associação ou negócio turístico interessado em financiar uma rota temática ou regional. A primeira receita seria um piloto de valor fixo. O apoio seria identificado com transparência e nunca mudaria respostas, dificuldade ou ranking.
>
> Nesse piloto, a proposta seria medir de forma agregada conclusão da rota, interesse declarado e acesso ao canal oficial, sem vender dados pessoais. Licenças recorrentes e comissões sobre reservas são possibilidades futuras, não receitas que já existem.
>
> Hoje, o núcleo funcional está publicado: quatro modos, cinquenta cidades, cinco rotas temáticas, descoberta após as respostas, intenção registrada, Minha rota, Cadernos e resultado turístico. Os próximos passos são testar com novos usuários, instrumentar o funil com privacidade e buscar o primeiro piloto comercial. Não queremos apenas testar se alguém conhece Minas. Queremos fazer essa pessoa escolher qual cidade conhecer depois. Obrigado.

## Demonstração: o que deixar preparado

Usar somente a versão oficial:

<https://minasguess-web.lucasfaria947.workers.dev/>

Antes da banca:

1. Aba 1: Home já posicionada nas cinco rotas.
2. Aba 2: partida pronta, antes de responder uma parada.
3. Aba 3: Coleção com pelo menos uma cidade em Minha rota.
4. Ensaiar resposta, clique em "Quero conhecer" e troca para a Coleção.
5. Não concluir seis paradas ao vivo. A demonstração deve provar apenas o ciclo principal.
6. Levar gravação curta ou capturas como plano B.
7. Ensaiar até terminar entre 4:35 e 4:50.

Não usar o protótipo DEV `entre-paradas` como prova de funcionalidade concluída. Ele é um estudo visual. O fluxo oficial já contém a descoberta completa e os controles de intenção.

## Respostas curtas para as perguntas da banca

### "Isso não continua sendo apenas um quiz?"

O quiz é a mecânica de entrada. Depois da resposta, o jogador descobre experiências, declara interesse e guarda cidades numa rota pessoal. A pontuação continua existindo, mas deixou de ser o único resultado.

### "Vocês estão nos 75-85%?"

O MVP funcional demonstrado está implementado. O que falta não impede jogar: testes com público externo, instrumentação agregada e validação do primeiro piloto comercial.

### "Como vocês ganham dinheiro?"

O modelo proposto começa com um piloto B2B2C de preço fixo: um destino ou negócio turístico financia uma rota ou campanha identificada com transparência. Depois de validar o resultado, pode evoluir para licença recorrente. Comissão por reserva é somente uma hipótese futura.

### "Vocês já têm clientes ou métricas?"

Ainda não há cliente pagante nem métricas agregadas de campanha. O produto já registra escolhas no dispositivo. O próximo passo é instrumentar eventos com privacidade e testar um piloto pequeno.

### "Por que um destino pagaria?"

Porque o jogo pode gerar atenção ativa antes de a pessoa começar a planejar. O piloto serviria justamente para medir conclusão, interesse declarado e encaminhamento ao canal oficial, além de validar a disposição real a pagar.

### "Isso vira publicidade disfarçada?"

Não. Todo apoio deve ser identificado, seguir os mesmos critérios editoriais e nunca alterar a resposta correta, a dificuldade ou o ranking. O MinasGuess não vende dados pessoais e não pretende usar banners genéricos.

### "Qual a diferença para um portal de turismo?"

O portal atende principalmente quem já procura informações. O MinasGuess tenta despertar a vontade antes dessa busca e, quando o interesse aparece, encaminha a pessoa para a fonte oficial de planejamento.
