'use client'

import { useLocale } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { getPathname, usePathname } from '@/i18n/navigation'

/** Each name is written in its own language, so it is never translated. */
const OTHER_LOCALE = {
  th: { locale: 'en', short: 'EN', name: 'English' },
  en: { locale: 'th', short: 'ไทย', name: 'ภาษาไทย' },
} as const

export function LocaleSwitch() {
  const other = OTHER_LOCALE[useLocale()]
  const pathname = usePathname()
  const query = useSearchParams().toString()
  const href = getPathname({ href: pathname, locale: other.locale })

  // A plain link: a full page load applies the new lang attribute cleanly.
  return (
    <a
      href={query ? `${href}?${query}` : href}
      hrefLang={other.locale}
      lang={other.locale}
      aria-label={`${other.short} ${other.name}`}
      className="inline-flex min-h-11 min-w-11 items-center justify-center font-semibold text-inherit"
    >
      {other.short}
    </a>
  )
}
