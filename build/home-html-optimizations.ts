const HOME_CLUE_IMAGE_SIZES = '(max-width: 48rem) 90vw, 54vw'

export function createHomeImagePreloadScript(imageSrcSet: string): string {
  const safeSrcSet = JSON.stringify(imageSrcSet).replaceAll('<', '\\u003c')
  const safeSizes = JSON.stringify(HOME_CLUE_IMAGE_SIZES)

  return `(function(){try{var p=new URLSearchParams(location.search);var s=p.get("screen");if(s&&s!=="home")return;var n=navigator;var c=n.connection||n.mozConnection||n.webkitConnection;if(c&&(c.saveData||/^(slow-2g|2g|3g)$/.test(c.effectiveType||"")))return;var l=document.createElement("link");l.rel="preload";l.as="image";l.type="image/avif";l.setAttribute("fetchpriority","high");l.setAttribute("imagesrcset",${safeSrcSet});l.setAttribute("imagesizes",${safeSizes});document.head.appendChild(l)}catch(_){}})();`
}

type OutputAssetLike = Readonly<{
  type: 'asset'
  source: string | Uint8Array
}>

export function inlineStylesheetLinks(html: string, bundle: Readonly<Record<string, unknown>>): string {
  let inlinedCount = 0
  const result = html.replace(/<link\b[^>]*>/gi, (tag) => {
    if (!/\brel=["']stylesheet["']/i.test(tag)) return tag
    const href = tag.match(/\bhref=["']([^"']+\.css(?:\?[^"']*)?)["']/i)?.[1]
    if (!href) return tag

    const assetKey = href.split('?')[0]?.replace(/^\//, '')
    const asset = assetKey ? bundle[assetKey] as OutputAssetLike | undefined : undefined
    if (!asset || asset.type !== 'asset') {
      throw new Error(`Cannot inline initial stylesheet: missing CSS asset for ${href}`)
    }

    const css = typeof asset.source === 'string'
      ? asset.source
      : new TextDecoder().decode(asset.source)
    inlinedCount += 1
    return `<style>${css.replace(/<\/style/gi, '\\3c /style')}</style>`
  })

  if (inlinedCount === 0) throw new Error('No initial stylesheet links found in built index.html')
  return result
}
