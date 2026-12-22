import { defineWranglerConfig } from 'wrangler/experimental-config'

export default defineWranglerConfig(() => ({
  uploadSourceMaps: true,
  assetsDirectory: '../@client/build/client',
}))
