import { For, Match, Switch } from 'solid-js'

const cls = 'break-words [columns:auto_35ch] [orphans:7] [column-gap:1rem] my-3'

export const Summary = (props: { lecture: Lecture }) => (
  <Switch>
    <Match when={props.lecture.summary_html?.trim()}>
      <div class={cls}>
        <div class="prose dark:prose-invert" innerHTML={props.lecture.summary_html} />
      </div>
    </Match>
    <Match when={props.lecture.summary?.trim()}>
      <div class={cls}>
        <div class="prose dark:prose-invert">
          <For
            each={(props.lecture.summary ?? '')
              .split('\n')
              .map((x) => x.trim())
              .filter(Boolean)}
          >
            {(item) => <p>{item}</p>}
          </For>
        </div>
      </div>
    </Match>
  </Switch>
)
