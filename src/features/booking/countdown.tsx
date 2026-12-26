'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { useRouter } from '@/i18n/navigation'

const TICK_MS = 1000

const toClock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/**
 * Counts down from the time the server measured, so a wrong clock on the device
 * doesn't matter. At zero it asks the server for the "time's up" page.
 */
export function Countdown({ secondsLeft }: { secondsLeft: number }) {
  const t = useTranslations('checkout')
  const router = useRouter()
  const [seconds, setSeconds] = useState(secondsLeft)

  // This page may come from the browser's history, with the time from back then.
  useEffect(() => router.refresh(), [router])

  useEffect(() => {
    const endsAt = Date.now() + secondsLeft * TICK_MS
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / TICK_MS))
      setSeconds(left)
      if (left > 0) return
      clearInterval(timer)
      router.refresh()
    }, TICK_MS)
    return () => clearInterval(timer)
  }, [secondsLeft, router])

  return (
    <p role="timer" className="mm-note">
      {t('heldFor', { time: toClock(seconds) })}
    </p>
  )
}
