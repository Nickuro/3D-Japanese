import { fileURLToPath } from 'node:url'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  runtimeConfig: { public: { gameUrl: '' } },
  devtools: { enabled: false },
  nitro: { externals: { inline: ['@babylonjs/core'] }, publicAssets: [{
    baseURL: '/fixtures',
    dir: fileURLToPath(new URL('../game/public/fixtures', import.meta.url))
  }] }
})
