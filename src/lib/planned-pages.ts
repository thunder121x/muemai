/** Designed but not built yet. Remove an entry when its real page is added. */
const PLANNED_PAGES: ReadonlySet<string> = new Set([
  'about',
  'cookies',
  'forgot-password',
  'hand',
  'privacy',
  'terms',
])

export function isPlannedPage(segments: readonly string[]): boolean {
  const [first = '', ...rest] = segments
  return PLANNED_PAGES.has(first) && rest.length === 0
}
