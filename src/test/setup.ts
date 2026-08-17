import '@testing-library/jest-dom/vitest'

// jsdom logs "not implemented" for these browser surfaces. Returning the same
// capability result used by the application keeps unit output quiet; real
// Canvas and media playback remain covered by Playwright.
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  configurable: true,
  value: () => null,
})

Object.defineProperty(HTMLMediaElement.prototype, 'play', {
  configurable: true,
  value: async () => undefined,
})

Object.defineProperty(HTMLMediaElement.prototype, 'pause', {
  configurable: true,
  value: () => undefined,
})
