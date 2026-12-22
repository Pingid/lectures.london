import { createEffect, createSignal, onSettled, snapshot } from 'solid-js'

import { useFuse, SearchResult } from './useFuse'
import { useStore } from './store'
import { router } from '../router'

export const useSearch = () => {
  const [results, setresults] = createSignal<SearchResult[]>([])
  const [query, setquery] = router.query('query')
  const [data] = useStore()

  const active = () => query().length > 1

  const fuse = useFuse((e) => (e.type === 'RESULTS' ? setresults(e.payload) : null))
  // Index before searching: effects run in order, so a new list is indexed before it is queried
  createEffect(
    () => snapshot(data.lectures),
    (lectures) => {
      fuse.send({ type: 'ADD_LECTURES', payload: { lectures, options } })
    },
  )
  createEffect(
    () => ({ lectures: data.lectures, query: active() ? query() : null }),
    ({ query }) => {
      if (query) fuse.send({ type: 'SEARCH', payload: query })
    },
  )
  onSettled(() => {
    const query = new URLSearchParams(window.location.search).get('query')
    if (query) setquery(query)
  })
  return { results, active }
}

const options = {
  threshold: 0.3,
  maxPatternLength: 32,
  minMatchCharLength: 3,
  includeMatches: true,
  findAllMatches: true,
  ignoreLocation: true,
  includeScore: true,
  shouldSort: true,
  keys: [
    {
      name: 'title',
      weight: 1,
    },
    {
      name: 'summary',
      weight: 0.3,
    },
    {
      name: 'host.name',
      weight: 0.8,
    },
  ],
}
