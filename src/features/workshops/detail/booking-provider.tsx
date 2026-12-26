'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import type { RoundOption } from './round-options'

const MIN_PEOPLE = 1

type Booking = {
  rounds: readonly RoundOption[]
  /** Missing only when no round is coming. */
  round: RoundOption | undefined
  people: number
  priceSatang: number
  totalSatang: number
  canAdd: boolean
  canRemove: boolean
  chooseRound: (id: string) => void
  addPeople: (change: 1 | -1) => void
}

const BookingContext = createContext<Booking | null>(null)

type BookingProviderProps = {
  rounds: readonly RoundOption[]
  priceSatang: number
  children: ReactNode
}

/** Shares the chosen round and number of people between the panel, the bar and the refund steps. */
export function BookingProvider({ rounds, priceSatang, children }: BookingProviderProps) {
  const [roundId, setRoundId] = useState(rounds[0]?.id)
  const [wantedPeople, setWantedPeople] = useState(MIN_PEOPLE)

  const round = rounds.find(({ id }) => id === roundId) ?? rounds[0]
  const maxPeople = round?.capacity ?? MIN_PEOPLE
  const people = Math.min(wantedPeople, maxPeople)

  const booking: Booking = {
    rounds,
    round,
    people,
    priceSatang,
    totalSatang: priceSatang * people,
    canAdd: people < maxPeople,
    canRemove: people > MIN_PEOPLE,
    chooseRound: setRoundId,
    addPeople: (change) =>
      setWantedPeople(Math.min(Math.max(people + change, MIN_PEOPLE), maxPeople)),
  }

  return <BookingContext value={booking}>{children}</BookingContext>
}

export function useBooking(): Booking {
  const booking = useContext(BookingContext)
  if (!booking) throw new Error('useBooking must be used inside BookingProvider')
  return booking
}
