# Rede, performance e partida offline

Este documento explica as decisões de entrega que permitem jogar o MinasGuess
em celular, economia de dados e conexões instáveis. Ele descreve o estado
vigente; não é uma proposta futura.

## Princípios

1. A fotografia atual nunca depende de baixar todo o catálogo.
2. Rede restrita reduz resolução e especulação, não remove conteúdo do jogo.
3. Renderização, prefetch e pacote offline escolhem imagens pela mesma política.
4. “Pronto para jogar offline” só aparece depois que o pacote inteiro foi
   validado e guardado pelo Service Worker.
5. Uma partida preparada conserva regras e ordem de cidades; não existe
   fallback silencioso para sorteio online.

## Política de rede

`src/app/network-policy.ts` expõe apenas dois estados:

- `normal`: permite preparar a próxima imagem em baixa prioridade;
- `constrained`: ativado por `Save-Data`, `slow-2g`, `2g` ou `3g`; limita
  imagens a 480 px e bloqueia preloads por intenção.

Quando a Network Information API não existe, o fallback é `normal`. A detecção
de AVIF é assíncrona; navegadores sem suporte recebem WebP.

`src/content/image-delivery.ts` concentra `srcset`, limite de largura, formato e
URL preferida. Componentes não devem recriar essa decisão localmente.

## Home e galeria

- A fotografia LCP é eager e prioritária.
- A rotação continua em quatro segundos e prepara no máximo uma foto futura.
- A galeria usa interseção: mobile carrega a rota visível e sua vizinha;
  desktop carrega o que realmente entrou no viewport.
- Placeholders usam a cor dominante editorial e o `<picture>` mantém JPEG como
  fallback para navegadores sem AVIF/WebP.
- A Home inicial e o retorno à Home usam o mesmo `landing-manifest`.

## Preparação offline

O botão aparece em Clássico, Desafio, Competição e Personalizado quando a
configuração já permite construir planos determinísticos.

Fluxo:

```text
configuração → MatchPlan(s) → cotação no SW → espaço disponível
             → cache temporário completo → sessão v2 persistida → Pronto
```

`src/app/offline-match.ts` implementa o `OfflineMatchCoordinator`. A sessão
guarda escopo, fingerprint, planos, cursor, pacote e estimativa. Mudar modo,
regras, rota, formato ou quantidade invalida a preparação correspondente.

O build gera `dist/client/offline-assets.json` com URL, bytes reais, papel,
tier e perfil. Chunks vêm do manifesto do Vite; não há regex de nomes nem lista
manual no runtime. O Service Worker aceita somente URLs desse manifesto.

Uma falha ou cancelamento não publica sessão incompleta. Sem controlador do
Service Worker, a UI explica que a função ainda está indisponível; o runtime
nunca grava o estado “Pronto” por conta própria.

## Cache e atualização

- Navegação normal é network-first com fallback para o shell.
- O cache preparado usa fingerprint SHA-256 do build e assets sem hash.
- Sessão com fingerprint antigo é descartada antes de oferecer início.
- Ranking, Passaporte, Minha rota, conquistas e segredos não pertencem ao
  pacote preparado e continuam no armazenamento local do jogador.
- O cache contém apenas os recursos da partida, não os 50 municípios completos.

## Gates e budgets

```bash
npm run network:check
npm run offline:budget
npm run offline:check
npm run budget
npm run sw:check
npm run qa:local
```

Metas vigentes:

- Home móvel: até 650 kB normal e 450 kB restrita;
- pacote solo: até 4 MB normal e 2 MB restrito, medido na combinação de seis cidades de maior peso (2 fotos, AVIF 480/720), não num sorteio;
- entrypoint da Home: até 115 kB gzip;
- bundle total: abaixo de 615 kB brutos.

Evidência local de 31/08/2026: 644/423 kB na Home e 2,31/1,89 MB no pacote
solo normal/restrito. A partir de 07/09/2026 o teto restrito de 2 MB é
auditado na combinação de maior peso, não no sorteio da partida de teste. A medição da Home bloqueia o Service Worker somente no
check para incluir transferências que antes podiam ocorrer fora da sessão CDP
da página. Depois da primeira foto, o núcleo e Modos são preparados em
paralelo; a transição validada ficou em 102/94 ms sem expor fallback.

## Limites conhecidos

- A preparação depende de Service Worker ativo e armazenamento suficiente.
- Links externos de planejamento turístico continuam exigindo internet.
- Playwright/WebKit não substitui teste manual em Safari/iPhone e Android real.
- A proveniência dos cinco assets originais da jornada do Pablo continua como
  verificação humana no checklist de release.
