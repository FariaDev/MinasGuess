# Checklist de publicação web

O visual está congelado para a beta. Este checklist valida publicação e
compatibilidade, não abre uma nova rodada de redesign.

## Automático

```bash
npm run qa:local
VITE_SITE_URL=https://minasguess-web.lucasfaria947.workers.dev npm run build:release
```

Confirme no `dist/client/index.html` que canonical, `og:url` e as imagens
sociais usam a origem do deploy (workers.dev ou domínio final).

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
- [ ] preview social conferido em uma ferramenta de Open Graph
- [ ] beta observada com 5–8 pessoas antes de mudanças visuais
- [ ] autoria/licença dos assets em `public/result-journey/` confirmada e
      registrada conforme o README desse diretório
