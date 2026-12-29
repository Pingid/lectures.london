/// <reference path="../.astro/types.d.ts" />
/// <reference types="urlpattern-polyfill" />
/// <reference types="astro/client" />

import type lecture from '../lectures.json'
import type host from '../hosts.json'

declare global {
  type Host = (typeof host)[number]
  type Lecture = (typeof lecture)[number]
  /** A lecture being viewed, `archived` when it came from storage rather than the current listing */
  type LectureState = Lecture & { archived?: boolean }
  interface Window {
    dataLayer: any[]
    gtag: (...args: any[]) => void
  }
  interface ImportMeta {
    env: { GA_TRACKING_ID: string; URL: string }
  }
}
