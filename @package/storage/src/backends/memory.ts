import { VersionConflictError, type IStorage } from '../types.js'

export const memoryStorage = (): IStorage => {
  const items = new Map<string, { data: Uint8Array; version: string }>()
  let writes = 0

  return {
    get: async (key) => items.get(key) ?? null,
    put: async (key, data, opts) => {
      if (opts?.version !== undefined && opts.version !== (items.get(key)?.version ?? null)) {
        throw new VersionConflictError(key)
      }
      items.set(key, { data, version: `${++writes}` })
    },
    list: async (prefix) => ({
      items: [...items.keys()]
        .filter((key) => key.startsWith(prefix))
        .sort()
        .map((key) => ({ key })),
    }),
    delete: async (key) => void items.delete(key),
    version: async (key) => items.get(key)?.version ?? null,
  }
}
