import type { InferEnv, UnwrapConfig } from 'cf/config'

import { Store } from '@package/storage'
import { r2Storage } from '@package/storage/r2'

import type { worker } from '../cloudflare.config.ts'

export type UiEnv = InferEnv<UnwrapConfig<typeof worker>>

const lectureRoute = /^\/api\/lectures\/([\w-]+)\/([\w-]+)$/

export default {
  async fetch(request: Request, env: UiEnv): Promise<Response> {
    const match = lectureRoute.exec(new URL(request.url).pathname)
    if (!match) return env.ASSETS.fetch(request)
    if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } })

    // Lectures that are no longer listed have no static page, so the 404 page looks them up here
    const result = await new Store(r2Storage(env.ARCHIVE)).get({ host: match[1]!, slug: match[2]! })
    if (!result) return Response.json({ error: 'Not found' }, { status: 404 })
    return Response.json(result, { headers: { 'Cache-Control': 'public, max-age=300' } })
  },
}
