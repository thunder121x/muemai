// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import messages from '../../../messages/en.json'
import { DecisionForm } from './decision-form'

const mocks = vi.hoisted(() => ({ decide: vi.fn() }))
vi.mock('./actions', () => ({ decide: mocks.decide }))

const t = messages.admin
const REVISION = '0b8f7a52-6f0e-4a38-9a51-0d1f3c6f2a11'
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))

beforeEach(() => {
  vi.resetAllMocks()
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <DecisionForm id="class-1" revision={REVISION} title="Kanom" />
    </NextIntlClientProvider>,
  )
})
afterEach(cleanup)

test('approves the version that is shown', async () => {
  mocks.decide.mockResolvedValue('changed')
  await press('Open this class: Kanom')
  expect(mocks.decide).toHaveBeenCalledWith({
    id: 'class-1',
    revision: REVISION,
    decision: 'approve',
  })
  expect(await screen.findByText(t.changed)).toBeTruthy()
})

test('needs a reason to send a class back', async () => {
  mocks.decide.mockRejectedValue(new Error('offline'))
  vi.spyOn(console, 'error').mockImplementation(() => {})
  await press('Send back: Kanom')
  await press(t.sendBack)
  expect(screen.getByText(t.needReason)).toBeTruthy()
  expect(document.activeElement).toBe(screen.getByLabelText(t.reason))
  await press(t.cancel)
  await press('Send back: Kanom')
  expect(screen.queryByText(t.needReason)).toBeNull()
  expect(mocks.decide).not.toHaveBeenCalled()

  await userEvent.type(screen.getByLabelText(t.reason), 'Too dark')
  await press(t.sendBack)
  expect(mocks.decide).toHaveBeenCalledWith(
    expect.objectContaining({ decision: 'return', reason: 'Too dark' }),
  )
  expect(await screen.findByText(t.failed)).toBeTruthy()
})
