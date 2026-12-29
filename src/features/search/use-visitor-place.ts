import { useState } from 'react'
import type { Place } from './distance'

const LOCATION_OPTIONS = { timeout: 10_000, maximumAge: 600_000 }

/** Where the visitor is, once they ask for it. It is only kept on this page. */
export function useVisitorPlace() {
  const [visitor, setVisitor] = useState<Place | null>(null)
  const [isLooking, setIsLooking] = useState(false)
  const [problem, setProblem] = useState<'denied' | 'unavailable' | null>(null)

  function toggle() {
    if (isLooking) return
    setProblem(null)
    if (visitor) return setVisitor(null)
    if (!navigator.geolocation) return setProblem('unavailable')

    setIsLooking(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => {
        setIsLooking(false)
        setVisitor({ latitude, longitude })
      },
      (error) => {
        setIsLooking(false)
        setProblem(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable')
      },
      LOCATION_OPTIONS,
    )
  }

  return { visitor, isLooking, problem, toggle }
}
