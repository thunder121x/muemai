import type { Locale } from '@/i18n/routing'

const TIME_ZONE = 'Asia/Bangkok'
const SATANG_PER_BAHT = 100

// The design's one- or two-letter days. Intl only offers longer Thai forms.
const THAI_WEEKDAYS: Readonly<Record<string, string>> = {
  Sun: 'อา.',
  Mon: 'จ.',
  Tue: 'อ.',
  Wed: 'พ.',
  Thu: 'พฤ.',
  Fri: 'ศ.',
  Sat: 'ส.',
}

const DATE_LOCALES: Readonly<Record<Locale, string>> = { th: 'th-TH', en: 'en-GB' }

export function formatBaht(satang: number): string {
  const hasSatang = satang % SATANG_PER_BAHT !== 0
  const amount = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: hasSatang ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(satang / SATANG_PER_BAHT)

  return `฿${amount}`
}

/** For example "ส. 9 ม.ค. 10:00 น." or "Sat 9 Jan, 10:00", always in Bangkok time. */
export function formatRoundStart(startsAt: Date, locale: Locale): string {
  const parts = new Intl.DateTimeFormat(DATE_LOCALES[locale], {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(startsAt)

  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((candidate) => candidate.type === type)?.value ?? ''

  const englishWeekday = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    weekday: 'short',
  }).format(startsAt)
  const weekday = locale === 'th' ? THAI_WEEKDAYS[englishWeekday] : englishWeekday

  const day = `${weekday} ${part('day')} ${part('month')}`
  const time = `${Number(part('hour'))}:${part('minute')}`

  return locale === 'th' ? `${day} ${time} น.` : `${day}, ${time}`
}
