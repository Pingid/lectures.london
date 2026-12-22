import type { JSX } from '@solidjs/web'
import { omit } from 'solid-js'
import { cn } from 'mcn'

const buttonClass = cn('flex gap-1 items-center hover:opacity-75')
const iconClass = cn('grid relative')

type Props<T extends 'a' | 'button'> = Omit<JSX.IntrinsicElements[T], 'class'> & { class?: string; icon?: JSX.Element }

export const Button = (props: Props<'button'>) => (
  <button {...omit(props, 'icon', 'children', 'class')} class={cn(buttonClass, props.class)}>
    <span class={iconClass}>{props.icon}</span>
    <span>{props.children}</span>
  </button>
)

export const ButtonLink = (props: Props<'a'>) => (
  <a {...omit(props, 'icon', 'children', 'class')} class={cn(buttonClass, props.class)}>
    <span class={iconClass}>{props.icon}</span>
    <span>{props.children}</span>
  </a>
)
