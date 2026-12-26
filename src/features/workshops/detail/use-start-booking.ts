import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'
import { startBooking } from '@/features/booking/actions'
import { useRouter } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'

type Choice = { roundId: string; people: number }

/** Holds the seats, then opens the booking. Anything that stops it becomes a message. */
export function useStartBooking(slug: string) {
  const t = useTranslations('workshop')
  const router = useRouter()
  const [isBooking, startTransition] = useTransition()
  const [problem, setProblem] = useState<string>()

  async function hold({ roundId, people }: Choice) {
    const result = await startBooking({ roundId, people }).catch((error: unknown) => {
      console.error('Could not reach the server', error)
      return { status: 'failed' } as const
    })

    switch (result.status) {
      case 'held':
        return router.push(`/checkout/${result.bookingId}`)
      case 'signedOut':
        // Come back to the same choice after logging in.
        return router.push(
          withNext('/login', `/workshops/${slug}?round=${roundId}&people=${people}`),
        )
      case 'full':
        setProblem(
          result.seatsLeft > 0 ? t('fewSeats', { count: result.seatsLeft }) : t('justFull'),
        )
        return router.refresh()
      case 'tooMany':
        return setProblem(t('tooManyHolds'))
      case 'closed':
        setProblem(t('roundClosed'))
        return router.refresh()
      case 'failed':
        return setProblem(t('bookFailed'))
    }
  }

  return {
    isBooking,
    problem,
    clearProblem: () => setProblem(undefined),
    book: (choice: Choice) => {
      setProblem(undefined)
      startTransition(() => hold(choice))
    },
  }
}
