# Checklist de publicação web

O visual está congelado para a beta. Este checklist valida publicação e compatibilidade, não abre uma nova rodada de redesign.

## Automático

```bash
npm run qa:local
VITE_SITE_URL=https://DOMINIO-FINAL npm run build:release
```

Confirme no `dist/client/index.html` que canonical, `og:url` e as imagens sociais usam o domínio final.

## Navegadores

- [ ] Chromium: gate E2E completo aprovado.
- [ ] Firefox: `npm run test:cross-browser` aprovado.
- [ ] WebKit/Safari: `npm run test:cross-browser` aprovado.
- [ ] Safari real no macOS: Home, áudio após interação, Clássico, Desafio, visualizador e Créditos.

## Celular real

Testar pelo menos um iPhone/Safari e um Android/Chrome quando houver aparelhos disponíveis:

- [ ] safe areas e barras do navegador não cobrem ações;
- [ ] sem zoom involuntário ao tocar controles;
- [ ] áudio começa somente depois da primeira interação;
- [ ] troca de pistas e visualizador respondem a toque, pinça e arraste;
- [ ] teclado não é necessário para concluir uma partida;
- [ ] Clássico e Desafio chegam ao resultado;
- [ ] Créditos abrem pelo rodapé da Home e links externos funcionam;
- [ ] recarregar mantém ranking local e não quebra a rota atual.

## Hospedagem

Preview atual (Worker Cloudflare `minasguess-web`):

- URL: https://minasguess-web.lucasfaria947.workers.dev
- Build de release: `VITE_SITE_URL=https://minasguess-web.lucasfaria947.workers.dev npm run build:release`
- Deploy: `npx wrangler deploy --config dist/server/wrangler.json`

Checklist:

- [x] preview HTTPS no ar (workers.dev); domínio customizado ainda opcional
- [ ] `VITE_SITE_URL` do build publicado bate com a origem real (workers.dev ou domínio final)
- [ ] fallback de SPA serve `index.html` para URLs públicas (deep-links sem 404)
- [ ] tipos MIME de AVIF, WebP, MP3, SVG e manifest estão corretos
- [ ] cache longo para assets versionados e cache curto para `index.html`
- [ ] preview social conferido em uma ferramenta de Open Graph
- [ ] beta observada com 5–8 pessoas antes de mudanças visuais
