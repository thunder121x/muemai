'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Icon } from '@/components/ui/icon'
import { getDistanceKm, roundDistance, type Place } from './distance'
import { useVisitorPlace } from './use-visitor-place'

export type NearbyItem = { id: string; place: Place | null; card: ReactNode }

/** Sorted in the browser, so where the visitor is never leaves it. */
export function NearbyResults({ items }: { items: readonly NearbyItem[] }) {
  const t = useTranslations('search')
  const { visitor, isLooking, problem, toggle } = useVisitorPlace()

  return (
    <>
      <div className="mb-6 flex flex-col items-start gap-2.5">
        <button
          type="button"
          aria-pressed={Boolean(visitor)}
          aria-disabled={isLooking}
          onClick={toggle}
          className="mm-btn mm-btn--soft mm-btn--s aria-pressed:bg-(--primary) aria-pressed:text-(--on-primary)"
        >
          <Icon name="pin" size={20} />
          {t('nearMe')}
        </button>
        <p role="status" className="text-base empty:sr-only">
          {isLooking && t('nearLooking')}
          {visitor && t('nearSorted')}
        </p>
        {problem && (
          <p role="alert" className="mm-note">
            {t(`near_${problem}`)}
          </p>
        )}
      </div>
      <div className="grid gap-x-6 gap-y-[26px] md:grid-cols-3 md:gap-y-8">
        {sortByDistance(items, visitor).map(({ id, card, km }) => (
          <div key={id}>
            {card}
            {km !== null && (
              <p className="mt-1 text-base">{t('nearDistance', { km: roundDistance(km) })}</p>
            )}
          </div>
        ))}
      </div>
    </>
  )
}

/** Houses without a known place come last. Equally far ones keep their order: soonest first. */
function sortByDistance(items: readonly NearbyItem[], visitor: Place | null) {
  const measured = items.map((item) => ({
    ...item,
    km: visitor && item.place ? getDistanceKm(visitor, item.place) : null,
  }))
  return visitor
    ? measured.toSorted((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity) || 0)
    : measured
}
