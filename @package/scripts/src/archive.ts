#!/usr/bin/env node

import { command, run, string, positional } from 'cmd-ts'
import { promises as fs } from 'node:fs'

import { Store, type ArchivedLecture } from '@package/storage'
import { s3Storage } from '@package/storage/s3'

const env = (name: string) => {
  const value = process.env[name]
  if (!value) throw new Error(`Missing environment variable ${name}`)
  return value
}

const app = command({
  name: 'archive',
  description: 'Save scraped lectures to storage, so that their pages outlive the listing',
  args: { lectures: positional({ type: string, displayName: 'lectures', description: 'Json file of lectures' }) },
  handler: async (args) => {
    const store = new Store(
      s3Storage({
        endpoint: env('ARCHIVE_S3_ENDPOINT'),
        bucket: env('ARCHIVE_S3_BUCKET'),
        accessKeyId: env('ARCHIVE_S3_ACCESS_KEY_ID'),
        secretAccessKey: env('ARCHIVE_S3_SECRET_ACCESS_KEY'),
        region: process.env.ARCHIVE_S3_REGION,
      }),
    )
    const lectures: ArchivedLecture[] = JSON.parse(await fs.readFile(args.lectures, 'utf-8'))
    await store.save(lectures)
    console.log(`Archived ${lectures.length} lectures`)
  },
})
run(app, process.argv.slice(2))
