import { createEffect, Show } from 'solid-js'
import dayjs from 'dayjs'

import { CalenderIcon, LinkIcon } from './Icons'
import { applyParams, slugit } from '../util'
import { ButtonLink } from './Button'
import { Summary } from './Summary'

export const LectureCard = (p: { lecture: LectureState }) => {
  let ref: HTMLDivElement | null = null
  createEffect(
    () => p.lecture,
    () => {
      const timeout = setTimeout(() => {
        if (ref) ref.scrollTop = 0
      }, 150)
      return () => clearTimeout(timeout)
    },
  )

  return (
    <div class="h-full max-h-full overflow-auto" ref={(x) => (ref = x)}>
      <div class="px-4 md:pl-0 md:pr-5 pt-5">
        <h2 onClick={() => document.getElementById(`${p.lecture.id}`)?.scrollIntoView()}>{p.lecture.title}</h2>

        <p class="py-2">{p.lecture.host.name}</p>
        <Show when={p.lecture.archived}>
          <p class="opacity-50">
            {dayjs(p.lecture.time_end || p.lecture.time_start).isBefore(dayjs())
              ? 'This lecture has already taken place'
              : 'This lecture is no longer listed, check the event link for details'}
          </p>
        </Show>
        <div class="grid grid-cols-2 gap-3 pt-6">
          <div class="font-medium">
            <p>
              {p.lecture.time_start &&
                dayjs(p.lecture.time_start).format(p.lecture.archived ? 'MMMM D, YYYY' : 'MMMM D')}
            </p>
            <p>
              <time datetime={p.lecture.time_start}>
                {p.lecture.time_start && dayjs(p.lecture.time_start).format('LT').toLowerCase()}
              </time>
              <time datetime={p.lecture.time_end}>
                {p.lecture.time_end && dayjs(p.lecture.time_end).format(' - LT').toLowerCase()}
              </time>
            </p>
          </div>
          <div>
            <p class="text-sm sm:text-base">{p.lecture.location}</p>
          </div>
        </div>

        <div class="flex gap-3 mt-5 py-1 justify-between relative border-b border-t">
          <ButtonLink icon={<LinkIcon />} rel="noopener noreferrer" target="_blank" href={p.lecture.link}>
            Event link
          </ButtonLink>

          {/* Calendar files are only built for listed lectures */}
          <Show when={!p.lecture.archived}>
            <ButtonLink
              icon={<CalenderIcon class="w-5 h-5" />}
              tabindex={0}
              href={applyParams('/:host/:lecture/calender.ics', {
                host: slugit(p.lecture.host.name),
                lecture: slugit(p.lecture.title),
              })}
            >
              Calendar
            </ButtonLink>
          </Show>
        </div>
        <div class="overflow-auto pb-24">
          <Summary lecture={p.lecture} />
        </div>
      </div>
    </div>
  )
}
