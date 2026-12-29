import { bindings, defineConfig, defineWorker } from 'cf/config'

import * as entrypoint from './src/index.ts' with { type: 'cf-worker' }

export const worker = defineWorker({
  name: 'lectures-london',
  compatibilityDate: '2026-11-23',
  compatibilityFlags: ['nodejs_compat'],
  entrypoint,
  observability: { enabled: true, traces: { enabled: true } },
  // Every page is prerendered: unknown urls get 404.html, and urls have no trailing slash (matching the client router)
  logpush: true,
  assets: { notFoundHandling: '404-page', htmlHandling: 'drop-trailing-slash' },
  env: { ASSETS: bindings.assets() },
})

export default defineConfig({ worker })
