import { request } from '@package/shears'

/** First schema.org Event embedded as JSON-LD on an Eventbrite event page. */
const jsonLdEvent = (html: string): any | undefined =>
  [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
    .map((m) => {
      try {
        return JSON.parse(m[1]!)
      } catch {
        return undefined
      }
    })
    .find((j: any) => /Event/.test(j?.['@type'] || ''))

/** Short event URL, so sources linking to the same event in different ways are recognised as duplicates */
export const eventbriteUrl = (href: string) => {
  const [, id] = /eventbrite\.[a-z.]+\/e\/(?:[^?#]*-)?(\d+)/.exec(href) ?? []
  return id ? `https://www.eventbrite.co.uk/e/${id}` : undefined
}

export const eventbriteEvent = async (url: string) => {
  const event = jsonLdEvent(await request(url).then((x) => x.text()))
  if (!event?.startDate) return undefined

  const offer = Array.isArray(event.offers) ? event.offers[0] : event.offers
  const price = Number(offer?.highPrice ?? offer?.lowPrice ?? offer?.price ?? NaN)
  const image: string | undefined = typeof event.image === 'string' ? event.image : event.image?.[0]

  return {
    title: event.name as string,
    time_start: event.startDate as string,
    time_end: event.endDate as string | undefined,
    location: (typeof event.location === 'string' ? event.location : event.location?.name) as string | undefined,
    description: event.description as string | undefined,
    image: image ? { src: image } : undefined,
    free: price === 0,
  }
}
