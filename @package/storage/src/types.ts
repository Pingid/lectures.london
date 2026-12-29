export type KvPutOptions = {
  /**
   * Optimistic concurrency precondition:
   * - `undefined`: unconditional write
   * - `null`: write only if the key does not currently exist (create-if-absent)
   * - `string`: write only if the key currently exists at this exact version
   *
   * Backends throw `VersionConflictError` when the precondition fails.
   */
  version?: string | null
}

export interface IStorage<R = Uint8Array<ArrayBufferLike>> {
  get: (key: string) => Promise<{ data: R; version: string } | null>
  put: (key: string, data: R, opts?: KvPutOptions) => Promise<void>
  list: (prefix: string, cursor?: string) => Promise<{ items: { key: string }[]; cursor?: string }>
  delete: (key: string) => Promise<void>
  version?(key: string): Promise<string | null>
}

export class VersionConflictError extends Error {
  constructor(key: string) {
    super(`Version conflict writing "${key}"`)
    this.name = 'VersionConflictError'
  }
}
