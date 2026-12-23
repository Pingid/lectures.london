import { fetchDom, sanitizeHtml, sanitizeText } from '../../utility/index.js'
import { eventbriteEvent, eventbriteUrl } from '../../utility/eventbrite.js'
import { crawler } from '../../context.js'

const info = {
  name: 'German Historical Institute London',
  website: 'https://www.ghil.ac.uk',
  bluesky: '@ghilondon.bsky.social',
}

// Lists lectures and seminars going back years, often without a year, so dates come from the booking page instead
const url = `${info.website}/events/lectures`

export const run = crawler(async () => {
  const dom = await fetchDom(url)

  const entries = Array.from(dom.document.querySelectorAll('.listelement')).flatMap((x: any) => {
    const text = (selector: string): string | undefined =>
      x.querySelector(selector)?.textContent.replace(/\s+/g, ' ').trim()

    const [year] = /20\d\d/.exec(text('.date') ?? '') ?? []
    const link = Array.from(x.querySelectorAll('a[href*="eventbrite"]'))
      .map((a: any) => eventbriteUrl(a.getAttribute('href')))
      .find(Boolean)

    // Skip seminars, anything that can't be booked and anything dated in an earlier year
    if (!/lecture/i.test(text('.category1') ?? '') || !link) return []
    if (year && Number(year) < new Date().getFullYear()) return []

    const speaker = text('.sub')
    const title = text('.h4')
      ?.replace(speaker ?? '', '')
      .trim()

    return [{ link, title, speaker, place: text('.place'), intro: x.querySelector('.intro')?.innerHTML }]
  })

  const lectures = await Promise.all(
    entries.map(async ({ link, title, speaker, place, intro }) => {
      const event = await eventbriteEvent(link)
      if (!event) return undefined

      const { description, ...rest } = event
      return {
        ...rest,
        title,
        link,
        link_booking: link,
        location: place?.replace('GHIL', info.name).replace('/', ' / ') ?? rest.location,
        speakers: speaker ? [{ name: speaker }] : [],
        summary: sanitizeText(intro) ?? description,
        summary_html: sanitizeHtml(intro),
      }
    }),
  )

  return { ...info, lectures: lectures.filter(Boolean) }
})
