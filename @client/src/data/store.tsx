import { createContext, createStore, onSettled, useContext, type Element } from 'solid-js'

const initial = {
  lectures: [] as Lecture[],
  loading: true,
}

type Store = ReturnType<typeof getStore>

export const StoreContext = createContext<Store>()
export const StoreProvider = (props: { store: Store; children: Element }) => (
  <StoreContext value={props.store}>{props.children}</StoreContext>
)
export const useStore = () => useContext(StoreContext)

export const getStore = (props: Partial<typeof initial>) => {
  const [state, set] = createStore({ ...initial, ...props })

  // The page ships with the first few lectures, load the rest once hydrated
  onSettled(() => {
    import('../../lectures.json')
      .then((x) =>
        set((s) => {
          s.lectures = x.default
        }),
      )
      .finally(() =>
        set((s) => {
          s.loading = false
        }),
      )
  })

  return [state, { set }] as const
}
