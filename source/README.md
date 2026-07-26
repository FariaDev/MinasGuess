# Fontes editoriais da aplicação web

Esta pasta torna o MinasGuess Web independente da implementação Construct 3.
Ela contém somente as fontes necessárias para reproduzir o conteúdo publicado:

- `files/classic_rounds.json`: 18 rodadas editoriais;
- `assets/city_images/sources.json`: créditos, licenças e caminhos das imagens;
- `images/`: 36 imagens ativas;
- `files/mg_audio_*.wav`: seis WAVs mestres próprios usados pelo pipeline.

Os arquivos foram copiados byte a byte do snapshot final preservado no
repositório privado `FariaDev/MinasGuess-Construct-Archive`.

Commit de proveniência do arquivo:

```text
933e2b0787e137dd450327be3b295c6e93d13044
```

Depois do corte de 2026-07-26, estas cópias passam a ser as fontes oficiais da
aplicação web. Alterações futuras devem acontecer aqui e ser seguidas por:

```bash
npm run content:generate
npm run audio:sync
npm run qa:local
```

Não edite manualmente `src/content/generated/`, `public/content/images/` ou
`public/audio/`; esses caminhos são derivados.
