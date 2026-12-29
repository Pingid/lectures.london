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
  env: {
    ASSETS: bindings.assets(),
    // Every lecture ever listed, written by `pnpm archive` after each deploy
    ARCHIVE: bindings.r2({
      name: 'lectures-london-archive',
      // Lets `pnpm archive` write to the local simulation, these are not real credentials
      dev: { experimentalS3Credentials: { accessKeyId: 'local', secretAccessKey: 'local-secret' } },
    }),
  },
})

export default defineConfig({ worker })
