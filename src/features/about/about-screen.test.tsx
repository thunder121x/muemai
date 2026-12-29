// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ComponentProps } from 'react'
import { expect, test, vi } from 'vitest'
import messages from '../../../messages/th.json'
import { AboutScreen } from './about-screen'

vi.mock('@/components/layout/site-header', () => ({ SiteHeader: () => null }))
vi.mock('@/i18n/navigation', () => ({ Link: (props: ComponentProps<'a'>) => <a {...props} /> }))

test('says what this is, how it works, and leads only to pages that exist', () => {
  render(
    <NextIntlClientProvider locale="th" messages={messages}>
      <AboutScreen />
    </NextIntlClientProvider>,
  )

  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('เคยเป็นมือใหม่')
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
  expect(screen.getByRole('heading', { name: messages.about.teachTitle })).toBeVisible()
  const links = screen.getAllByRole('link').map((link) => link.getAttribute('href'))
  expect(new Set(links)).toEqual(new Set(['/workshops']))
})
