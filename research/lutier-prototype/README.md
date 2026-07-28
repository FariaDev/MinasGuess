# Protótipo Lutier — Rota Aberta

Primeiro teste musical do Lutier para o MinasGuess. Estes arquivos são somente
para avaliação humana e não fazem parte do runtime nem de `public/audio/`.

## Direção

- emoção: curiosidade, movimento e leveza;
- uso pretendido: fundo do menu/quiz, sem competir com os efeitos;
- tom: Ré maior;
- andamento: 108 BPM;
- forma: abertura, estrada, mirante e retorno;
- instrumentos: piano elétrico FM, kalimba e subgrave;
- duração renderizada: 39,5 segundos, incluindo a cauda final do Lutier.

O arco dinâmico quase plano é intencional nesta avaliação: a faixa foi tratada
como música de fundo repetível, não como peça cinematográfica com clímax.

## Arquivos

- `minasguess-rota-aberta.synth`: instrumentos, canais, EQ, dinâmica e master;
- `minasguess-rota-aberta.score`: notas, acordes, seções e arranjo;
- `minasguess-rota-aberta-review-v1.wav`: mestre PCM estéreo, 44,1 kHz, 16 bits;
- `minasguess-rota-aberta-review-v1.mp3`: cópia leve para audição.

## Resultado técnico

- duração: 39,527778 s;
- loudness integrado: -21,5 LUFS;
- true peak: -1,5 dBTP;
- faixa dinâmica de loudness: 2,1 LU;
- largura medida: 0,0217;
- pico PCM: 0,839;
- seed: `42`;
- Lutier: commit
  [`c80e4d7c`](https://github.com/ctresb/lutier/tree/c80e4d7c55fb3db0757ede67713f1264ccddf932).

Os 31 testes DSP e os quatro testes golden do Lutier passaram antes do render.
A análise de mix ainda apontou sobreposição entre piano e kalimba na região de
250 Hz a 2 kHz. Depois de três iterações, ela foi preservada para decisão por
escuta, em vez de continuar corrigindo uma escolha estética apenas por números.

## Reprodução

Com Rust, Cargo e FFmpeg disponíveis:

```bash
git clone https://github.com/ctresb/lutier.git
cd lutier
git checkout c80e4d7c55fb3db0757ede67713f1264ccddf932
mkdir -p out
cargo run --release -- \
  /caminho/minasguess-rota-aberta.synth \
  /caminho/minasguess-rota-aberta.score \
  -o out/minasguess-rota-aberta.wav \
  --seed 42 \
  --mix-report
```

Os imports de presets são resolvidos relativamente à raiz do repositório do
Lutier, portanto o comando deve ser executado nessa raiz.

## Limites

- o arquivo ainda não foi preparado como loop contínuo;
- não foi testado junto aos efeitos do jogo;
- não existe integração, controle de volume ou mute no React;
- a adoção definitiva continua condicionada à avaliação estética e à
  clarificação da licença do Lutier.

## Crédito e licença

Música feita com o Lutier, de C3B —
[github.com/ctresb](https://github.com/ctresb).

As saídas estão sujeitas à
[Lutier License v1.1](https://github.com/ctresb/lutier/blob/c80e4d7c55fb3db0757ede67713f1264ccddf932/LICENSE).

