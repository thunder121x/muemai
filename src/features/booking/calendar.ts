type CalendarEvent = {
  id: string
  title: string
  location: string
  startsAt: Date
  endsAt: Date
  now: Date
}

const MAX_LINE_BYTES = 75

/** "20270109T030000Z" */
const toStamp = (date: Date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '')

const escapeText = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')

/** The format allows 75 bytes a line, and a Thai letter takes 3. Longer lines are continued. */
function foldLine(line: string): string {
  const { lines, current } = [...line].reduce(
    ({ lines, current }, character) =>
      Buffer.byteLength(current + character) > MAX_LINE_BYTES
        ? { lines: [...lines, current], current: ` ${character}` }
        : { lines, current: current + character },
    { lines: [] as string[], current: '' },
  )
  return [...lines, current].join('\r\n')
}

/** An .ics file, which Apple, Google and Outlook calendars can all open. */
export function buildCalendar({ id, title, location, startsAt, endsAt, now }: CalendarEvent) {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Muemai//Booking//EN',
    'BEGIN:VEVENT',
    `UID:${id}@muemai`,
    `DTSTAMP:${toStamp(now)}`,
    `DTSTART:${toStamp(startsAt)}`,
    `DTEND:${toStamp(endsAt)}`,
    `SUMMARY:${escapeText(title)}`,
    `LOCATION:${escapeText(location)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ]
    .map(foldLine)
    .join('\r\n')
}
