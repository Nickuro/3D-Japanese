import { fileURLToPath } from 'node:url'
import { stagePronunciations } from '../../tools/audio/stage.mjs'

const workspace=fileURLToPath(new URL('../../',import.meta.url))
const cache=fileURLToPath(new URL('./node_modules/.cache/pronunciation/',import.meta.url))
const appBaseURL=process.env.NUXT_APP_BASE_URL || '/'
export default defineNuxtConfig({
  pages: true, compatibilityDate: '2025-07-15', devtools: { enabled: false },
  app: { baseURL: appBaseURL },
  ssr: true,
  routeRules: {
    '/**': { prerender: true }
  },
  nitro: { 
    publicAssets: [{baseURL:'/pronunciation',dir:stagePronunciations(workspace,cache)}],
    prerender: { crawlLinks: true }
  }
})
