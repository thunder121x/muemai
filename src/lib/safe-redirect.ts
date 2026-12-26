const HOME = '/'
// Never a real host. It only gives relative paths something to resolve against.
const BASE = 'http://internal.invalid'

/** Remembers where to go after logging in or signing up. Home is the default, so it is left out. */
export const withNext = (pathname: '/login' | '/signup', next: string) =>
  next === HOME ? pathname : `${pathname}?next=${encodeURIComponent(next)}`

/** Returns a path inside this site. Anything that could lead elsewhere becomes the home page. */
export function getSafeRedirect(value: string | string[] | undefined): string {
  if (typeof value !== 'string' || !value.startsWith('/')) return HOME
  if (!URL.canParse(value, BASE)) return HOME

  // Browsers drop tabs and treat "\" as "/", so check the parsed URL, not the raw text.
  const url = new URL(value, BASE)
  if (url.origin !== BASE || url.pathname.startsWith('//')) return HOME

  return url.pathname + url.search
}
