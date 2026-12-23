import '@total-typescript/ts-reset'
import { request } from '@package/shears'

import { crawler } from '../../context.js'
import { sanitizeText } from '../../utility/index.js'
import { eventbriteEvent } from '../../utility/eventbrite.js'

const info = {
  name: 'Guildhall Library',
  website: 'https://www.cityoflondon.gov.uk/things-to-do/guildhall-library/Pages/default.aspx',
  twitter: '@GuildhallLib',
}

const org = 'https://www.eventbrite.co.uk/o/guildhall-library-3623855655'

/** Unique event detail URLs from an Eventbrite organiser page. */
const eventUrls = (html: string) => [
  ...new Set(html.match(/https:\/\/www\.eventbrite\.[a-z.]+\/e\/[a-z0-9-]+tickets-\d+/g) || []),
]

export const run = crawler(async () => {
  const html = await request(org).then((x) => x.text())

  const lectures = await Promise.all(
    eventUrls(html).map(async (link) => {
      const event = await eventbriteEvent(link)
      if (!event) return undefined

      const { description, ...rest } = event
      return { ...rest, link, summary: sanitizeText(description) }
    }),
  )

  return { ...info, lectures: lectures.filter(Boolean) }
})
