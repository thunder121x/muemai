/** Designed but not built yet. Remove an entry when its real page is added. */
const PLANNED_PAGES: ReadonlySet<string> = new Set([
  'about',
  'cookies',
  'forgot-password',
  'hand',
  'privacy',
  'terms',
  'tickets',
  'workshops',
])

export function isPlannedPage(segments: readonly string[]): boolean {
  const [first = '', ...rest] = segments
  const isWorkshopDetail = first === 'workshops' && rest.length === 1

  return PLANNED_PAGES.has(first) && (rest.length === 0 || isWorkshopDetail)
}
