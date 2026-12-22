import { For, Show } from 'solid-js'
import dayjs from 'dayjs'
import { cn } from 'mcn'

import { LectureListItem } from './LectureItem'

export const LectureList = (props: { lectures: Lecture[]; loading?: boolean }) => {
  return (
    <div class="w-full">
      <div class="relative -z-0 grid grid-cols-1 md:grid-cols-1 lg:grid-cols-1 gap-2 sm:gap-1">
        <For each={props.lectures}>
          {(lecture, i) => <LectureRow lecture={lecture} previous={props.lectures[i() - 1]} />}
        </For>
      </div>
      <h4 class="w-full text-center my-12">
        <Show when={props.loading} fallback="end">
          <span class={cn('transition-all animate-pulse opacity-100')}>Loading</span>
        </Show>
      </h4>
    </div>
  )
}

const LectureRow = (props: { lecture: Lecture; previous?: Lecture }) => {
  // Show a heading when the day changes, and the time only when it differs from the row above
  const matchesPrevious = (format: string) =>
    !!props.previous &&
    dayjs(props.previous.time_start).format(format) === dayjs(props.lecture.time_start).format(format)

  return (
    <>
      <Show when={!matchesPrevious('YYYY-MM-DD')}>
        <div class="bg-bg sticky top-[var(--header-height)] pt-0 z-20 mt-6 border-b flex justify-between">
          <p class="py-2 sm:px-2">{dayjs(props.lecture.time_start).format(`dddd`)}</p>
          <p class="py-2 sm:px-2">{dayjs(props.lecture.time_start).format(`MMM D`)}</p>
        </div>
      </Show>
      <LectureListItem lecture={props.lecture} disableTime={matchesPrevious('YYYY-MM-DD HH:mm')} />
    </>
  )
}
