import { createSignal, Match, onSettled, Switch } from 'solid-js'

import { Page } from '../index'
import { Page404 } from './404'

type LecturePath = { host: string; slug: string }
type Result =
  { status: 'loading' | 'missing' | 'failed' } | { status: 'found'; lecture: LectureState; path: LecturePath }

/** Shown for any url without a static page. Looks for a lecture that is no longer listed before giving up */
export const ArchivePage = () => {
  const [result, setResult] = createSignal<Result>({ status: 'loading' })
  const found = () => {
    const x = result()
    return x.status === 'found' ? x : undefined
  }

  onSettled(() => {
    let disposed = false
    findLecture(window.location.pathname)
      .catch((): Result => ({ status: 'failed' }))
      .then((x) => {
        if (disposed) return
        if (x.status === 'found') {
          document.title = x.lecture.title
          // The lecture may have been renamed since this url was published
          const path = `/${x.path.host}/${x.path.slug}`
          if (path !== window.location.pathname) window.history.replaceState(window.history.state, '', path)
        }
        setResult(x)
      })
    return () => {
      disposed = true
    }
  })

  return (
    <Switch>
      <Match when={result().status === 'loading'}>
        <Message>
          <span class="animate-pulse">Loading</span>
        </Message>
      </Match>
      <Match when={result().status === 'missing'}>
        <Page404 />
      </Match>
      <Match when={result().status === 'failed'}>
        <Message>Something went wrong, please try again later</Message>
      </Match>
      <Match when={found()}>
        {(x) => (
          <Page
            data={{ lectures: [] }}
            page={{
              key: '/:host/:lecture',
              params: { host: x().path.host, lecture: x().path.slug },
              state: x().lecture,
            }}
          />
        )}
      </Match>
    </Switch>
  )
}

const Message = (props: { children: any }) => (
  <div class="w-full h-[100dvh] flex items-center justify-center">
    <p>{props.children}</p>
  </div>
)

const findLecture = async (pathname: string): Promise<Result> => {
  const match = /^\/([\w-]+)\/([\w-]+)\/?$/.exec(pathname)
  if (!match) return { status: 'missing' }

  const response = await fetch(`/api/lectures/${match[1]}/${match[2]}`)
  if (response.status === 404) return { status: 'missing' }
  if (!response.ok) throw new Error(`Failed to load lecture: ${response.status}`)

  const { lecture, path }: { lecture: Lecture; path: LecturePath } = await response.json()
  return { status: 'found', lecture: { ...lecture, archived: true }, path }
}
