import { fetchDom } from '../../utility/index.js'
import { eventbriteEvent, eventbriteUrl } from '../../utility/eventbrite.js'
import { crawler } from '../../context.js'

const info = {
  name: 'Royal Historical Society',
  website: 'https://royalhistsoc.org',
}

export const run = crawler(async () => {
  const dom = await fetchDom(`${info.website}/events/`)
  // The events page is hand written: each upcoming event is a linked heading followed by its details, while past events
  // don't link to Eventbrite. Times and price are read from the Eventbrite page itself.
  const headings = Array.from(dom.document.querySelectorAll('.entry-content h4'))

  const lectures = await Promise.all(
    headings.map(async (heading: any) => {
      const link = eventbriteUrl(heading.querySelector('a')?.getAttribute('href') ?? '')
      if (!link) return undefined

      const event = await eventbriteEvent(link)
      if (!event) return undefined

      const { description, ...rest } = event
      const subtitle = heading.nextElementSibling
      // The line after the subtitle reads "<time>, <date>, <venue>. Booking ...", and is more accurate than Eventbrite
      const details: string = subtitle?.nextElementSibling?.textContent.replace(/\s+/g, ' ') ?? ''
      const [, venue] = /20\d\d,\s*(.+?)\.\s*Booking/.exec(details) ?? []

      return {
        ...rest,
        title: heading.textContent.trim().replace(/^[‘'"]|[’'"]$/g, ''),
        link,
        link_booking: link,
        location: venue?.replace(/^online$/, 'Online') ?? rest.location,
        summary: subtitle?.textContent.replace(/\s+/g, ' ').trim() || description,
      }
    }),
  )

  return { ...info, lectures: lectures.filter(Boolean) }
})
