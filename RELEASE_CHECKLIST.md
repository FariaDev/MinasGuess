# Checklist de publicação web

O visual está congelado para a beta. Este checklist valida publicação e
compatibilidade, não abre uma nova rodada de redesign.

## Última publicação verificada

- Data: **22/09/2026**
- Commit publicado: **`1fcd8bf`**
- Cloudflare Worker: **`minasguess-web`**
- Version ID: **`140b42e2-73dd-44e1-8e9e-8c257bde6ba8`**
- Validação local: **459 unitários + 317 E2E**, sem falhas finais
  (140 skips previstos), via `npm run qa:local`.
- Conteúdo, áudio, assets, lint, build, SW e budgets aprovados.
- Build de release com canonical/OG absolutos aprovado.
- Produção conferida: canonical/og:url/og:image absolutos, CSP por nonce em
  GET, 301 do hostname legado preservando caminho+query, caches
  30 dias/immutable, `llms.txt` e `ai-catalog.json` publicados como arquivos
  reais (com cópia idêntica em `/.well-known/ai-catalog.json`), brand com
  `?v=6`, e SW/manifesto offline byte a byte iguais aos artefatos locais.
- Service Worker ativo em produção com caches versionados pelo fingerprint;
  segunda visita renderiza a Home offline pelo shell em cache.
- PageSpeed (3 execuções pós-deploy): performance **0,95–0,96 mobile /
  1,00 desktop**; `label-content-name-mismatch` confirmado passando e
  `ard-schema` em 0,9 com um único item *Low* de media type (detalhe no
  AGENTS.md). CLS 0,089 mobile / 0,015 desktop, causado por swap de web
  fonts e investigado no AGENTS.md.
- Fingerprint do Service Worker:
  `91c32f53c63f1fa774c26eda2bb344db005d3246674ce314fb2a5e2f8309c487`.

Esta seção registra evidência da última entrega. Os itens manuais abaixo
continuam abertos até validação em aparelhos reais.

## Automático

```bash
npm run qa:local
VITE_SITE_URL=https://minasguess.com.br npm run build:release
```

Confirme no `dist/client/index.html` que canonical, `og:url`, as imagens
sociais e a tag `data-cf-beacon` (placeholder do analytics) estão presentes.

## Service worker

- [ ] O build gerou `dist/client/sw.js` com fingerprint SHA-256 (sem o
      placeholder) usando `npm run sw:fingerprint`; não há versão manual para
      bumpar em `public/sw.js`.
- [ ] `npm run brand:check` confirmou que a imagem social versionada usa o
      mesmo lockup vigente da navbar.
- [ ] Se o deploy trocou imagens/áudio/fontes ou outros assets **sem** hash,
      confirmar que o build foi executado novamente para recalcular o cache.
- [ ] Após o deploy, conferir no Chrome (DevTools › Application): SW ativo,
      segunda visita funciona offline com o shell servido do cache.

O gate `npm run offline:budget` mede o pacote solo nas seis cidades de maior
peso e recusa qualquer combinação acima de 4 MB normal / 2 MB restrito.
`npm run offline:check` cobre uma partida solo completa e uma competição
preparada contra `vite preview`. Nenhum dos dois substitui o teste do Worker
publicado no Chrome real.

## Analytics (opcional)

- [ ] Para ligar o Cloudflare Web Analytics: habilitar no dashboard e definir a
      variável `CF_ANALYTICS_TOKEN` no Worker (`wrangler secret put` ou painel).
      Sem a variável, o beacon não vai ao ar — nada quebra.

## Navegadores

- [ ] Chromium: gate E2E completo aprovado.
- [ ] Firefox: `npm run test:cross-browser` aprovado.
- [ ] WebKit/Safari: `npm run test:cross-browser` aprovado.
- [ ] Safari real no macOS: Home, áudio após interação, Clássico, Desafio,
      Competição/Personalizado se usados no playtest, visualizador, transição
      turística, Caderno de cidade, Coleção, Créditos e os dois botões de
      compartilhamento (issue #2).

## Validação humana (uma rodada, três issues)

Use o [protocolo de validação humana](PLAYTEST_PROTOCOL.md) e preencha o
registro em branco antes de marcar os itens abaixo. Este documento ainda não
indica que a rodada foi realizada.

- [ ] issue #1: 5–8 pessoas concluíram o roteiro (ou parte, com notas);
- [ ] issue #2: notas por dispositivo abaixo;
- [ ] issue #6: bloco de share, ranking e Coleção pós-reload concluído.

## Celular real

Testar pelo menos um iPhone/Safari e um Android/Chrome quando houver aparelhos
disponíveis:

- [ ] safe areas e barras do navegador não cobrem ações;
- [ ] sem zoom involuntário ao tocar controles;
- [ ] áudio começa somente depois da primeira interação;
- [ ] troca de pistas e visualizador respondem a toque, pinça e arraste;
- [ ] teclado não é necessário para concluir uma partida;
- [ ] Clássico e Desafio chegam ao resultado;
- [ ] transição turística e folha de dica abrem e fecham por toque;
- [ ] Créditos abrem pelo rodapé da Home e links externos funcionam;
- [ ] recarregar mantém ranking local e não quebra a rota atual;
- [ ] compartilhar partida e carimbo funciona pelo share nativo do aparelho;
- [ ] “Preparar partida offline” conclui o preparo e a partida roda com a rede
      cortada.

## Hospedagem

Produção (Worker Cloudflare **`minasguess-web`**):

- URL oficial: https://minasguess.com.br
- Hostname legado: https://minasguess-web.lucasfaria947.workers.dev (301 para a origem oficial, preservando caminho e query)
- Build de release:
  `VITE_SITE_URL=https://minasguess.com.br npm run build:release`
- Deploy: `npx wrangler deploy --config dist/server/wrangler.json`

Checklist:

- [ ] domínio customizado HTTPS no ar; workers.dev preservado como redirecionamento
- [ ] `VITE_SITE_URL` do HTML publicado bate com `https://minasguess.com.br`
      (canonical / og:url / og:image absolutos)
- [x] fallback de SPA serve `index.html` para deep-links (`?screen=…`)
- [x] tipos MIME de AVIF, WebP, MP3, JS, PNG e HTML razoáveis no preview
- [x] `index.html` com cache curto / revalidate (`max-age=0, must-revalidate`)
- [x] headers de cache por prefixo servidos pelo `worker/index.ts`
- [ ] preview social conferido em uma ferramenta de Open Graph
- [ ] `robots.txt` / `sitemap.xml` / JSON-LD publicados com a origem oficial
- [ ] beta observada com 5–8 pessoas antes de mudanças visuais
- [ ] autoria/licença dos assets em `public/result-journey/` confirmada e
      registrada conforme o README desse diretório
