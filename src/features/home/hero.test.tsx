// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import messages from '../../../messages/th.json'
import { CRAFTS } from '../workshops/crafts'
import { HandStory } from './hand-story'
import { Hero } from './hero'

vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="#link">{children}</a>,
}))

const show = (ui: ReactNode) =>
  render(
    <NextIntlClientProvider locale="th" messages={messages}>
      {ui}
    </NextIntlClientProvider>,
  )

afterEach(cleanup)

test('offers every craft and a search', () => {
  show(<Hero />)

  for (const craft of CRAFTS) {
    expect(screen.getByRole('link', { name: messages.crafts[craft] })).toBeInTheDocument()
  }
  expect(screen.getByLabelText(messages.home.searchLabel)).toBeInTheDocument()
})

test('tells the hand story in four steps', () => {
  show(<HandStory />)

  expect(screen.getAllByRole('listitem')).toHaveLength(4)
})
