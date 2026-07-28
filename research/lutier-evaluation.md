# Avaliação do Lutier para a trilha do MinasGuess

Data da avaliação: 2026-07-26  
Versão observada: [`c80e4d7c`](https://github.com/ctresb/lutier/tree/c80e4d7c55fb3db0757ede67713f1264ccddf932)

## Conclusão

O Lutier é um candidato forte para um **protótipo offline de uma faixa curta**,
mas ainda não deve virar dependência do jogo nem pipeline oficial.

Ele resolve bem a autoria reproduzível: instrumentos e mix ficam em `.synth`,
a composição fica em `.score`, a seed é explícita e o resultado é renderizado
em WAV. Isso se encaixa no MinasGuess como ferramenta de desenvolvimento:

```text
.synth + .score
-> Lutier fora do jogo
-> WAV mestre
-> pós-processamento e validação do loop
-> audio:sync
-> arquivo web
-> adapter React
```

O jogo não precisa embarcar Rust, o Lutier ou suas DSLs. O adapter atual ainda
precisará ganhar, separadamente, ciclo de vida de música, volume, loop e
tratamento das políticas de autoplay.

## O que o projeto oferece

- Engine offline em Rust `0.1.0`; o núcleo não declara crates externos.
- DSL `.synth` para síntese, modelagem física, mixer, efeitos e master.
- DSL `.score` para notas, acordes, seções, arranjo, tempo, swing, humanização e
  automações.
- Render determinístico por CLI, com seed configurável, WAV e MP3 opcional via
  FFmpeg.
- Presets de teclas, pads, baixos, percussão, orquestra, cordas, natureza, SFX e
  mixagem.
- Fontes textuais pequenas e auditáveis em Git.
- Uma skill de composição que prescreve briefing artístico, render, medição e
  iteração.
- Uma interface web local simples para editar e renderizar `.synth` e `.score`.

Fontes: [README](https://github.com/ctresb/lutier/blob/c80e4d7c55fb3db0757ede67713f1264ccddf932/README.md),
[Cargo.toml](https://github.com/ctresb/lutier/blob/c80e4d7c55fb3db0757ede67713f1264ccddf932/Cargo.toml),
[skill Maestro](https://github.com/ctresb/lutier/blob/c80e4d7c55fb3db0757ede67713f1264ccddf932/.claude/skills/maestro/SKILL.md)
e [DAW local](https://github.com/ctresb/lutier/tree/c80e4d7c55fb3db0757ede67713f1264ccddf932/daw).

O `synthdesk` não deve ser confundido com um editor completo do Lutier. A
própria documentação ainda lista a compilação do grafo para `.synth/.score`
como trabalho futuro:
[synthdesk/README.md](https://github.com/ctresb/lutier/blob/c80e4d7c55fb3db0757ede67713f1264ccddf932/synthdesk/README.md).

## Encaixe no MinasGuess

O encaixe é melhor que o das experiências anteriores com Strudel e projetos
manuais em DAWs porque:

1. partitura, instrumentos e parâmetros permanecem editáveis em texto;
2. uma faixa pode ser reproduzida a partir de fontes versionadas;
3. agentes podem alterar uma decisão musical pontual sem reconstruir um projeto
   binário;
4. o WAV final pode entrar como mestre no pipeline já existente.

Ele não resolve direção artística. Motivo, identidade, duração, densidade,
relação com os efeitos e fadiga durante a partida continuam dependendo de
decisão e escuta humanas. Relatórios de mix também não substituem avaliação no
jogo real.

## Bloqueios e riscos

### 1. Loop

O render acrescenta quatro segundos de cauda depois do último evento e não
oferece metadados de loop nem export de loop contínuo. Um BGM precisará ser
composto com fronteira adequada e depois cortado, testado e possivelmente
crossfaded fora do Lutier. O mestre de trabalho deve ser WAV; MP3 pode introduzir
padding de codec.

Fontes:
[`render.rs`](https://github.com/ctresb/lutier/blob/c80e4d7c55fb3db0757ede67713f1264ccddf932/src/render.rs),
[`main.rs`](https://github.com/ctresb/lutier/blob/c80e4d7c55fb3db0757ede67713f1264ccddf932/src/main.rs)
e [`wavio.rs`](https://github.com/ctresb/lutier/blob/c80e4d7c55fb3db0757ede67713f1264ccddf932/src/wavio.rs).

### 2. Licença

A licença própria v1.1:

- exige crédito visível para qualquer uso público das saídas;
- permite incorporar uma saída em um jogo, inclusive comercial, sem royalties,
  desde que o áudio não seja a oferta principal e o crédito seja mantido;
- restringe a monetização separada de uma OST sem transformação humana
  substancial;
- também trata `.synth` e `.score` como saídas sujeitas às condições.

Há tensão entre a concessão geral de uso do software apenas para fins não
comerciais e a permissão específica para saídas em obras maiores comerciais.
A intenção parece permitir a trilha dentro de um jogo comercial, mas a redação
não é uma licença aberta padrão. Antes de adoção definitiva ou monetização do
MinasGuess, é prudente obter confirmação escrita do autor e preservar a
licença/crédito exigidos. Isto é uma avaliação técnica, não aconselhamento
jurídico.

Fonte: [Lutier License v1.1](https://github.com/ctresb/lutier/blob/c80e4d7c55fb3db0757ede67713f1264ccddf932/LICENSE).

### 3. Maturidade

No momento da avaliação:

- repositório criado em 2026-07-05 e último push em 2026-07-13;
- versão `0.1.0`;
- um contribuidor, 2 estrelas e nenhum fork;
- nenhum release ou tag;
- nenhum workflow de CI versionado;
- 22 commits concentrados em oito dias.

É um volume expressivo de implementação, mas ainda não demonstra estabilidade,
compatibilidade futura ou manutenção sustentada.

Fontes: [metadados da API do GitHub](https://api.github.com/repos/ctresb/lutier),
[commits](https://github.com/ctresb/lutier/commits/main),
[releases](https://github.com/ctresb/lutier/releases) e
[tags](https://github.com/ctresb/lutier/tags).

### 4. Validação ainda incompleta

O repositório possui 31 testes DSP e quatro casos de áudio golden na versão
observada. Porém, os fingerprints `.fp` não são versionados: numa clonagem
limpa, a primeira execução cria o resultado corrente e passa. Isso reduz a
força do gate de regressão entre ambientes.

Não foi possível executar `cargo test` ou ouvir o render nesta avaliação porque
Rust/Cargo não está instalado nesta máquina. FFmpeg e FFprobe estão disponíveis.
Qualidade sonora, tempo de render e determinismo bit a bit ainda precisam de
prova local.

Fonte: [`tests/golden.rs`](https://github.com/ctresb/lutier/blob/c80e4d7c55fb3db0757ede67713f1264ccddf932/tests/golden.rs).

## Próximo passo recomendado

Fazer um spike descartável, sem tocar no runtime:

1. confirmar com o autor o uso pretendido e o texto de crédito;
2. instalar Rust de forma explícita;
3. fixar o commit avaliado, em vez de acompanhar `main`;
4. produzir uma única faixa de 30–45 segundos em `.synth` e `.score`;
5. renderizar WAV, medir o áudio e preparar manualmente um loop contínuo;
6. ouvir em A/B com os efeitos do MinasGuess no celular e no desktop;
7. só depois decidir se a faixa e as fontes entram no repositório e se o
   adapter de música deve ser reintroduzido.

Critério de aprovação: loop sem clique, identidade coerente com o jogo, trilha
que não fatigue nem masque os efeitos, volume consistente, licença confirmada e
fontes reproduzíveis.
