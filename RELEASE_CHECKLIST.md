# Checklist de publicação web

O visual está congelado para a beta. Este checklist valida publicação e
compatibilidade, não abre uma nova rodada de redesign.

## Última publicação verificada

- Data: **31/08/2026**
- Commit publicado: **`bae0357`**
- Cloudflare Worker: **`minasguess-web`**
- Version ID: **`de63fbc5-ce8a-4058-a75b-e86d7cd89762`**
- `qa:local`: **420 unitários + 288 E2E**, sem falhas
- Rede real, sem SW no medidor: **644 kB normal / 423 kB restrita** na Home
- Home → Modos: **85 ms normal / 93 ms em 4G ruim** no Worker, sem fallback
- Offline: **2,31 MB normal / 1,89 MB restrito** no pacote solo validado
- Produção: Home e deep-link responderam `200`; CSP, HSTS, cache, canonical,
  OG, entry `index-BHN2O-Mf.js` e fingerprint
  `c268cd6f76d7f0aabbc58f8f1c8800b71798bbd2bad6be31cbea531bc009a041`
  do Service Worker foram conferidos após o deploy.

Esta seção registra evidência da última entrega. Os itens manuais abaixo
continuam abertos até validação em aparelhos reais.

## Automático

```bash
npm run qa:local
VITE_SITE_URL=https://minasguess-web.lucasfaria947.workers.dev npm run build:release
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

O gate automatizado `npm run offline:check` cobre uma partida solo completa e
uma competição preparada contra `vite preview`. Ele não substitui o teste do
Worker publicado no Chrome real.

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

Preview atual (Worker Cloudflare **`minasguess-web`**):

- URL: https://minasguess-web.lucasfaria947.workers.dev
- Build de release:
  `VITE_SITE_URL=https://minasguess-web.lucasfaria947.workers.dev npm run build:release`
- Deploy: `npx wrangler deploy --config dist/server/wrangler.json`

Checklist:

- [x] preview HTTPS no ar (workers.dev); domínio customizado ainda opcional
- [x] `VITE_SITE_URL` do HTML publicado bate com a origem workers.dev
      (canonical / og:url / og:image absolutos)
- [x] fallback de SPA serve `index.html` para deep-links (`?screen=…`)
- [x] tipos MIME de AVIF, WebP, MP3, JS, PNG e HTML razoáveis no preview
- [x] `index.html` com cache curto / revalidate (`max-age=0, must-revalidate`)
- [x] headers de cache por prefixo servidos pelo `worker/index.ts`
- [ ] preview social conferido em uma ferramenta de Open Graph
- [ ] `robots.txt` / `sitemap.xml` / JSON-LD revisados se houver troca de
      domínio (três arquivos citam a origem workers.dev)
- [ ] beta observada com 5–8 pessoas antes de mudanças visuais
- [ ] autoria/licença dos assets em `public/result-journey/` confirmada e
      registrada conforme o README desse diretório
