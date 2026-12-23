import * as s from '@package/shears'
import unfluffModule from 'unfluffjs'

// The package's ESM entry wraps the function in a second `default`
const unfluff = (unfluffModule as unknown as { default: (html: string) => { text?: string } }).default

import { parseStartEnd } from '../../utility/index.js'
import { crawler } from '../../context.js'

const info = {
  name: 'Goldsmiths',
  website: 'https://www.gold.ac.uk/',
  twitter: '@GoldsmithsUoL',
}

// The site's own "Lecture" filter returns nothing, so list every event and filter on each page's category instead
const url = 'https://www.gold.ac.uk/events/'

const image = s.map(
  s.query({
    src: s.query('.hero__image@style'),
  }),
  (x) => {
    if (!x.src) return undefined
    const [_, r] = /\'(.*?)\'/gim.exec(x.src) || []
    if (!r) return undefined
    return { src: `https://www.gold.ac.uk${r}` }
  },
)

const lecture = s.query({
  title: 'h1',
  category: 'meta[name="category"]@content',
  image,
  summary: s.map(s.query(s.html), (x) => (x ? unfluff(x).text : undefined)),
  location: `meta[name="location"]@content`,
  times: s.map(s.query('meta[name="dates"]@content'), (x) => {
    if (!x) return []
    return x
      .split(',')
      .filter((x) => !!x.trim())
      .map(parseStartEnd)
  }),
})

/** Listing links go through a search redirect that serves a blank page, so take the real URL from its `url` param */
const eventUrl = (href: string) => new URL(href, url).searchParams.get('url') ?? new URL(href, url).href

const getLectures = async () => {
  const links = await s.goto(url, s.query(['article.teaser--event > a@href']))()
  // Recurring events are listed once per date, so fetch each page once before expanding its dates
  const unique = [...new Set(links.filter((x): x is string => !!x).map(eventUrl))]

  return Promise.all(
    unique.map((link) =>
      s
        .goto(link, lecture)()
        .then((x) => ({ ...x, link })),
    ),
  )
}

const getHost = () =>
  s
    .goto(info.website, s.query({ description: 'meta[name="description"]@content' }))()
    .then((x) => ({ ...info, description: x.description || '' }))

export const run = crawler(async () => {
  const events = await getLectures()
  const host = await getHost()
  return {
    ...host,
    lectures: events
      .filter((x) => x.category === 'Lecture')
      .map((x) => (x.times || []).map((time) => ({ ...x, ...time, free: true })))
      .flat(),
  }
})
