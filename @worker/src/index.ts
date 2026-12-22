import type { InferEnv, UnwrapConfig } from 'cf/config'

import type { worker } from '../cloudflare.config.ts'

export type UiEnv = InferEnv<UnwrapConfig<typeof worker>>

export default {
  fetch(request: Request, env: UiEnv): Promise<Response> | Response {
    return env.ASSETS.fetch(request)
  },
}
