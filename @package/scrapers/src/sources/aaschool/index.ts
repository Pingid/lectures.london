import { request } from '@package/shears'

import { fetchDom, parseStartEnd, sanitizeHtml, sanitizeText } from '../../utility/index.js'
import { crawler } from '../../context.js'
import { Lecture } from '../../entities.js'

const info = {
  name: 'Architectural Association School of Architecture',
  website: 'https://www.aaschool.ac.uk/',
  twitter: '@AASchool',
}

const DAY = 24 * 60 * 60 * 1000

/**
 * The What's On listing page errors server side, so discover events through the sitemap. It holds thousands of past
 * events, so keep pages edited recently and ignore the days where the CMS re-saved its archive in bulk.
 */
const eventUrls = (sitemap: string) => {
  const entries = [...sitemap.matchAll(/<loc>([^<]*\/public\/whats-on\/[^<]*)<\/loc>\s*<lastmod>([^<]*)/g)].map(
    ([, url, modified]) => ({ url: url!, modified: modified! }),
  )
  const perDay = new Map<string, number>()
  for (const x of entries) perDay.set(x.modified.slice(0, 10), (perDay.get(x.modified.slice(0, 10)) ?? 0) + 1)

  return entries
    .filter((x) => perDay.get(x.modified.slice(0, 10))! <= 50)
    .filter((x) => Date.now() - Date.parse(x.modified) < 120 * DAY)
    .map((x) => x.url)
}

const getLecture = async (link: string): Promise<Lecture | undefined> => {
  const dom = await fetchDom(link)
  const event = Array.from(dom.document.querySelectorAll('script[type="application/ld+json"]'))
    .map((x: any) => JSON.parse(x.textContent))
    .find((x) => x['@type'] === 'Event')
  if (!event || /open days?|open jury|juries|how to apply/i.test(event.name)) return undefined

  // The JSON-LD startDate is London time mislabelled as UTC, so read the date and time shown on the page instead
  const text = dom.document.body.innerHTML.replace(/<script[\s\S]*?<\/script>/g, '').replace(/(<[^>]*>)+/g, '\n')
  const [, date] = /\nDate\n([^\n]+)/.exec(text) ?? []
  const [, time] = /\nTime\n([^\n]+)/.exec(text) ?? []
  if (!date || !time) return undefined

  return {
    ...parseStartEnd(`${date}, ${time}`),
    link,
    title: event.name,
    summary: sanitizeText(event.description),
    summary_html: sanitizeHtml(event.description),
    image: event.image?.url ? { src: event.image.url } : undefined,
    location: event.location?.name,
    free: true,
  }
}

export const run = crawler(async () => {
  const sitemap = await request(`${info.website}sitemap.xml`).then((x) => x.text())
  // A few event pages fail to render, so skip those rather than losing the rest
  const lectures = await Promise.all(eventUrls(sitemap).map((url) => getLecture(url).catch(() => undefined)))

  return { ...info, lectures: lectures.filter(Boolean) }
})
