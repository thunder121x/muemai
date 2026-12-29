import type { Locale } from '@/i18n/routing'

const TIME_ZONE = 'Asia/Bangkok'
const SATANG_PER_BAHT = 100
const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000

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

/** Counts whole days, so two dates can be compared by their day in Thailand (UTC+7 all year). */
export const getBangkokDay = (date: Date) => Math.floor((date.getTime() + 7 * HOUR_MS) / DAY_MS)

/** "2027-01-09", the date in Thailand, as date fields use it. */
export const getBangkokDate = (date: Date) =>
  new Date(date.getTime() + 7 * HOUR_MS).toISOString().slice(0, 10)

function getParts(date: Date, locale: Locale) {
  const parts = new Intl.DateTimeFormat(DATE_LOCALES[locale], {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)

  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((candidate) => candidate.type === type)?.value ?? ''

  return {
    dayOfMonth: part('day'),
    month: part('month'),
    time: `${Number(part('hour'))}:${part('minute')}`,
  }
}

/** "10:00", the same in both languages. */
export const formatTime = (date: Date) => getParts(date, 'en').time

/** "9 ม.ค." or "9 Jan" */
export function formatDay(date: Date, locale: Locale): string {
  const { dayOfMonth, month } = getParts(date, locale)
  return `${dayOfMonth} ${month}`
}

/** "ธ.ค." or "Dec", with the year when it is another one. Thai years count from 543 BC. */
export function formatMonth(date: Date, locale: Locale, now: Date): string {
  if (getBangkokDate(date).slice(0, 4) === getBangkokDate(now).slice(0, 4)) {
    return getParts(date, locale).month
  }
  return new Intl.DateTimeFormat(DATE_LOCALES[locale], {
    timeZone: TIME_ZONE,
    month: 'short',
    year: 'numeric',
  }).format(date)
}

/** "ส." or "Sat" */
export function formatWeekday(date: Date, locale: Locale): string {
  const weekday = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE,
    weekday: 'short',
  }).format(date)

  return locale === 'th' ? (THAI_WEEKDAYS[weekday] ?? weekday) : weekday
}

/** Both ends of a range. The first leaves out its month when both share it: "3" and "6 ม.ค." */
export function formatDayRange(from: Date, to: Date, locale: Locale) {
  const start = getParts(from, locale)
  const isSameMonth = start.month === getParts(to, locale).month

  return {
    from: isSameMonth ? start.dayOfMonth : formatDay(from, locale),
    to: formatDay(to, locale),
  }
}

/** For example "ส. 9 ม.ค. 10:00 น." or "Sat 9 Jan, 10:00", always in Bangkok time. */
export function formatRoundStart(startsAt: Date, locale: Locale): string {
  const day = `${formatWeekday(startsAt, locale)} ${formatDay(startsAt, locale)}`
  const time = formatTime(startsAt)

  return locale === 'th' ? `${day} ${time} น.` : `${day}, ${time}`
}
