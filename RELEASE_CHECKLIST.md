# Checklist de publicação web

O visual está congelado para a beta. Este checklist valida publicação e
compatibilidade, não abre uma nova rodada de redesign.

## Última publicação verificada

- Data: **07/09/2026**
- Commit publicado: **`47ebe55`**
- Cloudflare Worker: **`minasguess-web`**
- Version ID: **`69dfc904-48e7-432d-a47e-8db7d8f56607`**
- Validação local: **450 unitários + 294 E2E**, sem falhas finais;
  unitários com dois workers e E2E em dois shards (128 skips previstos).
- Conteúdo, áudio, assets, lint, build, SW e budgets aprovados.
- Rede local sem SW no medidor: **424 kB restrita**, Modos **92 ms**;
  pacote preparado preserva **14 JS / 5 CSS**.
- Offline local: **2,69 MB normal / 1,93 MB restrito** no pior pacote solo
  (seis cidades de maior peso; tetos 4 MB / 2 MB).
- Build de release com canonical/OG absolutos aprovado.
- Produção: Home e Coleção responderam `200`; CSP, HSTS, canonical,
  entry `index-DScEhLxZ.js`, ausência do placeholder de analytics e igualdade
  do SW/manifesto offline com os artefatos locais confirmadas após o deploy.
- Fingerprint do Service Worker:
  `1d8aa06963a1f8152ca322f43eef0ecb1cfad40b853f73d9d2cb83b747fdd94d`.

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
      Competição/Personalizado se usados no playtest, visualizador, Coleção e
      Créditos.

## Celular real

Testar pelo menos um iPhone/Safari e um Android/Chrome quando houver aparelhos
disponíveis:

Use o [protocolo de playtest manual](PLAYTEST_PROTOCOL.md) e preencha o
registro em branco antes de marcar os itens abaixo. Este documento ainda não
indica que esse teste foi realizado.

- [ ] safe areas e barras do navegador não cobrem ações;
- [ ] sem zoom involuntário ao tocar controles;
- [ ] áudio começa somente depois da primeira interação;
- [ ] troca de pistas e visualizador respondem a toque, pinça e arraste;
- [ ] teclado não é necessário para concluir uma partida;
- [ ] Clássico e Desafio chegam ao resultado;
- [ ] Créditos abrem pelo rodapé da Home e links externos funcionam;
- [ ] recarregar mantém ranking local e não quebra a rota atual.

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
