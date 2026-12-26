import { expect, test } from 'vitest'
import { buildCalendar } from './calendar'

const event = {
  id: 'b1',
  title: 'Kanom, krok; on coals',
  location: 'บ้านขนม พระนคร กรุงเทพฯ บ้านขนม พระนคร กรุงเทพฯ',
  startsAt: new Date('2027-01-09T03:00:00Z'),
  endsAt: new Date('2027-01-09T06:00:00Z'),
  now: new Date('2027-01-01T00:00:00Z'),
}

test('writes the class with its exact time and safe text', () => {
  const lines = buildCalendar(event).split('\r\n')

  expect(lines).toContain('DTSTART:20270109T030000Z')
  expect(lines).toContain('DTEND:20270109T060000Z')
  expect(lines).toContain('SUMMARY:Kanom\\, krok\\; on coals')
})

test('keeps every line within 75 bytes without losing text', () => {
  const file = buildCalendar(event)

  expect(file.split('\r\n').every((line) => Buffer.byteLength(line) <= 75)).toBe(true)
  expect(file.replaceAll('\r\n ', '')).toContain(`LOCATION:${event.location}`)
})

test('text can’t add lines of its own', () => {
  expect(buildCalendar({ ...event, title: 'A\r\nEND:VEVENT' })).toContain('SUMMARY:A\\nEND:VEVENT')
})
