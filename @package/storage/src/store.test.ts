import { expect, it } from 'vitest'

import { memoryStorage } from './backends/memory.js'
import { Store, type ArchivedLecture } from './store.js'
import { VersionConflictError } from './types.js'

const lecture = (p: Partial<ArchivedLecture> = {}): ArchivedLecture => ({
  id: 'a',
  link: 'https://example.com/a',
  title: 'On Law: Part 1',
  time_start: '2027-01-05T18:30:00.000Z',
  host: { id: 'h', name: "King's College" },
  ...p,
})

it('finds a lecture by its url', async () => {
  const store = new Store(memoryStorage())
  await store.save([lecture()])
  expect(await store.get({ host: 'kings-college', slug: 'on-law-part-1' })).toEqual({
    lecture: lecture(),
    path: { host: 'kings-college', slug: 'on-law-part-1' },
  })
})

it('returns null for an unknown url', async () => {
  expect(await new Store(memoryStorage()).get({ host: 'a', slug: 'b' })).toBe(null)
})

it('keeps lectures missing from later saves', async () => {
  const store = new Store(memoryStorage())
  await store.save([lecture()])
  await store.save([])
  expect(await store.get({ host: 'kings-college', slug: 'on-law-part-1' })).not.toBe(null)
})

it('resolves an old url to the renamed lecture', async () => {
  const store = new Store(memoryStorage())
  await store.save([lecture()])
  await store.save([lecture({ title: 'On Justice' })])
  const old = await store.get({ host: 'kings-college', slug: 'on-law-part-1' })
  expect(old?.lecture.title).toBe('On Justice')
  expect(old?.path.slug).toBe('on-justice')
})

it('gives a shared url to the last lecture', async () => {
  const store = new Store(memoryStorage())
  await store.save([lecture(), lecture({ id: 'b' })])
  expect((await store.get({ host: 'kings-college', slug: 'on-law-part-1' }))?.lecture.id).toBe('b')
})

it('saves more lectures than are written at once', async () => {
  const backend = memoryStorage()
  await new Store(backend).save(Array.from({ length: 100 }, (_, i) => lecture({ id: `${i}`, title: `Talk ${i}` })))
  expect((await backend.list('lectures/')).items).toHaveLength(100)
  expect((await backend.list('paths/')).items).toHaveLength(100)
})

it('rejects conditional writes when the version differs', async () => {
  const backend = memoryStorage()
  const data = new Uint8Array([1])
  await backend.put('k', data, { version: null })
  await expect(backend.put('k', data, { version: null })).rejects.toThrow(VersionConflictError)
  await backend.put('k', data, { version: await backend.version!('k') })
  await expect(backend.put('k', data, { version: 'old' })).rejects.toThrow(VersionConflictError)
})
