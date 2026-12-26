'use client'

import { useBooking } from './booking-provider'
import { Fact } from './fact'

/** How long the chosen round is, and when. */
export function RoundTime() {
  const { round } = useBooking()
  return round ? <Fact art="calendar" label={round.length} detail={round.time} /> : null
}
