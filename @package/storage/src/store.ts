import type { Entity } from '@package/scrapers'

import type { IStorage } from './types.js'
import { lecturePath } from './slug.js'

export type ArchivedLecture = Pick<
  Entity.Lecture,
  'link' | 'title' | 'location' | 'time_start' | 'time_end' | 'image' | 'summary' | 'summary_html'
> & {
  id: string
  host: { id: string; name: string; twitter?: string }
}

export type LecturePath = { host: string; slug: string }

const CONCURRENCY = 16

const lectureKey = (id: string) => `lectures/${id}.json`
const pathKey = (p: LecturePath) => `paths/${p.host}/${p.slug}.json`

/**
 * Archive of every lecture that has been listed. Lectures are stored by id, with a pointer from each url they have
 * been published at, so old urls keep working when a title changes.
 */
export class Store {
  constructor(private readonly backend: IStorage) {}

  /** Find a lecture by its url. `path` is its current url, which differs from the request if it was since renamed */
  async get(p: LecturePath): Promise<{ lecture: ArchivedLecture; path: LecturePath } | null> {
    const pointer = await this.read<{ id: string }>(pathKey(p))
    if (!pointer) return null
    const lecture = await this.read<ArchivedLecture>(lectureKey(pointer.id))
    return lecture && { lecture, path: lecturePath(lecture) }
  }

  /** Add or update lectures. Nothing is ever removed, and if two share a url the last one given gets it */
  async save(lectures: ArchivedLecture[]) {
    const pointers = new Map(lectures.map((x) => [pathKey(lecturePath(x)), { id: x.id }]))
    // Lectures go first so that a pointer never leads to a missing lecture
    await each(lectures, (x) => this.write(lectureKey(x.id), x))
    await each([...pointers], ([key, pointer]) => this.write(key, pointer))
  }

  private async read<T>(key: string): Promise<T | null> {
    const item = await this.backend.get(key)
    return item && (JSON.parse(new TextDecoder().decode(item.data)) as T)
  }

  private write(key: string, value: unknown) {
    return this.backend.put(key, new TextEncoder().encode(JSON.stringify(value)))
  }
}

const each = async <T>(items: T[], fn: (item: T) => Promise<void>) => {
  const queue = items.values()
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      for (const item of queue) await fn(item)
    }),
  )
}
