'use client'

import { useTranslations } from 'next-intl'
import { createContext, useContext, useState, type ReactNode } from 'react'
import type { RoundOption } from './round-options'
import { useStartBooking } from './use-start-booking'

const MIN_PEOPLE = 1

type Booking = {
  rounds: readonly RoundOption[]
  /** Missing when every round is full, or when the chosen one filled up. */
  round: RoundOption | undefined
  hasOpenRounds: boolean
  people: number
  priceSatang: number
  totalSatang: number
  canAdd: boolean
  canRemove: boolean
  isBooking: boolean
  problem: string | undefined
  chooseRound: (id: string) => void
  addPeople: (change: 1 | -1) => void
  book: () => void
}

const BookingContext = createContext<Booking | null>(null)

/** A choice made before logging in, taken from the web address. */
export type InitialChoice = { round: string; people: number }

type BookingProviderProps = {
  slug: string
  rounds: readonly RoundOption[]
  priceSatang: number
  initialChoice?: InitialChoice
  children: ReactNode
}

/** Shares the chosen round and number of people between the panel, the bar and the refund steps. */
export function BookingProvider({
  slug,
  rounds,
  priceSatang,
  initialChoice,
  children,
}: BookingProviderProps) {
  const t = useTranslations('workshop')
  const openRounds = rounds.filter(({ seatsLeft }) => seatsLeft > 0)
  const [roundId, setRoundId] = useState(initialChoice?.round ?? openRounds[0]?.id)
  const [wantedPeople, setWantedPeople] = useState(initialChoice?.people ?? MIN_PEOPLE)
  const { isBooking, problem, clearProblem, book } = useStartBooking(slug)

  // Never falls back to another day by itself: that could book the wrong one.
  const round = openRounds.find(({ id }) => id === roundId)
  const hasOpenRounds = openRounds.length > 0
  const maxPeople = round?.seatsLeft ?? MIN_PEOPLE
  const people = Math.min(wantedPeople, maxPeople)
  const lostRound = hasOpenRounds && !round ? t('pickAgain') : undefined

  const booking: Booking = {
    rounds,
    round,
    hasOpenRounds,
    people,
    priceSatang,
    totalSatang: priceSatang * people,
    canAdd: people < maxPeople,
    canRemove: people > MIN_PEOPLE,
    isBooking,
    problem: problem ?? lostRound,
    chooseRound: (id) => {
      clearProblem()
      setRoundId(id)
    },
    addPeople: (change) => {
      clearProblem()
      setWantedPeople(Math.min(Math.max(people + change, MIN_PEOPLE), maxPeople))
    },
    book: () => {
      if (round) book({ roundId: round.id, people })
    },
  }

  return <BookingContext value={booking}>{children}</BookingContext>
}

export function useBooking(): Booking {
  const booking = useContext(BookingContext)
  if (!booking) throw new Error('useBooking must be used inside BookingProvider')
  return booking
}
