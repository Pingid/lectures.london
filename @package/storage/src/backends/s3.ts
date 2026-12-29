import { AwsClient } from 'aws4fetch'

import { VersionConflictError, type IStorage } from '../types.js'

export type S3Options = {
  /** e.g. `https://<account>.r2.cloudflarestorage.com` */
  endpoint: string
  bucket: string
  accessKeyId: string
  secretAccessKey: string
  region?: string
}

/** Storage using any S3 compatible api: R2, AWS, MinIO, Backblaze... */
export const s3Storage = (opts: S3Options): IStorage => {
  const client = new AwsClient({
    accessKeyId: opts.accessKeyId,
    secretAccessKey: opts.secretAccessKey,
    region: opts.region ?? 'auto',
    service: 's3',
    retries: 4,
  })
  const bucket = `${opts.endpoint.replace(/\/+$/, '')}/${opts.bucket}`

  const request = async (method: string, path: string, init?: { body?: Uint8Array; headers?: HeadersInit }) => {
    const response = await client.fetch(`${bucket}${path}`, { method, ...init } as RequestInit)
    if (response.ok || response.status === 404 || response.status === 412) return response
    throw new Error(`S3 ${method} ${path} failed: ${response.status} ${await response.text()}`)
  }

  /** A 404 also covers a missing bucket, which must not be mistaken for a missing key */
  const missing = async (response: Response) => {
    if (response.status !== 404) return false
    const body = await response.text()
    if (body.includes('NoSuchBucket')) throw new Error(`S3 bucket "${opts.bucket}" does not exist`)
    return true
  }

  return {
    get: async (key) => {
      const response = await request('GET', objectPath(key))
      if (await missing(response)) return null
      return { data: new Uint8Array(await response.arrayBuffer()), version: etag(response) }
    },
    put: async (key, data, putOpts) => {
      const headers: Record<string, string> = { 'Content-Type': 'application/octet-stream' }
      if (putOpts?.version === null) headers['If-None-Match'] = '*'
      else if (putOpts?.version !== undefined) headers['If-Match'] = `"${putOpts.version}"`

      const response = await request('PUT', objectPath(key), { body: data, headers })
      // Some services answer 404 to a conditional write when the key doesn't exist
      if (response.status === 412 || ((await missing(response)) && putOpts?.version)) {
        throw new VersionConflictError(key)
      }
      if (!response.ok) throw new Error(`S3 PUT ${key} failed: ${response.status}`)
    },
    list: async (prefix, cursor) => {
      const query = new URLSearchParams({ 'list-type': '2', 'encoding-type': 'url', prefix })
      if (cursor) query.set('continuation-token', cursor)
      const response = await request('GET', `?${query}`)
      if (!response.ok) throw new Error(`S3 list "${prefix}" failed: ${response.status} ${await response.text()}`)

      const xml = await response.text()
      const next = xml.match(/<NextContinuationToken>(.*?)<\/NextContinuationToken>/s)?.[1]
      return {
        // `encoding-type=url` means keys never contain xml entities
        items: [...xml.matchAll(/<Key>(.*?)<\/Key>/gs)].map((x) => ({
          key: decodeURIComponent(x[1]!.replace(/\+/g, ' ')),
        })),
        cursor: next && unescapeXml(next),
      }
    },
    delete: async (key) => void (await missing(await request('DELETE', objectPath(key)))),
    version: async (key) => {
      const response = await request('HEAD', objectPath(key))
      return response.ok ? etag(response) : null
    },
  }
}

const objectPath = (key: string) => `/${key.split('/').map(encodeURIComponent).join('/')}`

/** Unquoted, to match the versions given by the R2 binding */
const etag = (response: Response) => (response.headers.get('etag') ?? '').replace(/^W\//, '').replace(/"/g, '')

const unescapeXml = (str: string) =>
  str
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
