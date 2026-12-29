import { VersionConflictError, type IStorage } from '../types.js'

/** The parts of a Cloudflare `R2Bucket` binding used here, so this package doesn't need the Workers types */
export interface R2BucketLike {
  get(key: string): Promise<{ etag: string; arrayBuffer(): Promise<ArrayBuffer> } | null>
  head(key: string): Promise<{ etag: string } | null>
  put(key: string, data: Uint8Array, opts?: { onlyIf?: Headers }): Promise<unknown>
  list(opts: { prefix: string; cursor?: string }): Promise<{
    objects: { key: string }[]
    truncated: boolean
    cursor?: string
  }>
  delete(key: string): Promise<void>
}

/** Storage using a Cloudflare R2 binding, for use inside a Worker */
export const r2Storage = (bucket: R2BucketLike): IStorage => ({
  get: async (key) => {
    const object = await bucket.get(key)
    return object && { data: new Uint8Array(await object.arrayBuffer()), version: object.etag }
  },
  put: async (key, data, opts) => {
    if (opts?.version === undefined) return void (await bucket.put(key, data))
    const onlyIf = new Headers(opts.version === null ? { 'If-None-Match': '*' } : { 'If-Match': `"${opts.version}"` })
    // R2 resolves to null, rather than throwing, when the condition isn't met
    if (!(await bucket.put(key, data, { onlyIf }))) throw new VersionConflictError(key)
  },
  list: async (prefix, cursor) => {
    const result = await bucket.list({ prefix, cursor })
    return {
      items: result.objects.map((x) => ({ key: x.key })),
      cursor: result.truncated ? result.cursor : undefined,
    }
  },
  delete: (key) => bucket.delete(key),
  version: async (key) => (await bucket.head(key))?.etag ?? null,
})
