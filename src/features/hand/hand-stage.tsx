'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Craft } from '@/features/workshops/crafts'
import { Link } from '@/i18n/navigation'
import { markHandSeen } from './actions'
import { HAND_CRAFTS } from './fingers'
import { getDripStyle, HandArt, type PartState } from './hand-art'

/** Going back in the browser shows the same page again, but a stain drips on only once. */
const alreadyDripped = new Set<string>()

type NewStain = { bookingId: string; appearedAt: Date }

export type StagePart = {
  craft: Craft
  state: PartState
  href: string
  /** Only for a stain this person has not seen yet. */
  newStain?: NewStain
}

const getKey = ({ bookingId, appearedAt }: NewStain) => `${bookingId} ${appearedAt.getTime()}`

type HandStageProps = {
  parts: readonly StagePart[]
  heading: ReactNode
  /** The main button, under the list. */
  children: ReactNode
}

/** The hand and its list. Pointing at a finger or an item in the list lights up both. */
export function HandStage({ parts, heading, children }: HandStageProps) {
  const t = useTranslations('hand')
  const tCrafts = useTranslations('crafts')
  const locale = useLocale()
  const [active, setActive] = useState<Craft | null>(null)
  const [newStains] = useState(() =>
    parts.flatMap(({ craft, newStain }) =>
      newStain && !alreadyDripped.has(getKey(newStain)) ? [{ craft, ...newStain }] : [],
    ),
  )
  const links = useRef(new Map<Craft, HTMLAnchorElement>())

  useEffect(() => {
    if (newStains.length === 0) return
    newStains.forEach((stain) => alreadyDripped.add(getKey(stain)))
    const newest = Math.max(...newStains.map(({ appearedAt }) => appearedAt.getTime()))
    markHandSeen(new Date(newest)).catch((error: unknown) =>
      console.error('Could not reach the server', error),
    )
  }, [newStains])

  const dripping = newStains.map(({ craft }) => craft)
  const stained = parts.filter(({ state }) => state === 'stained')
  const label =
    stained.length === 0
      ? t('altNone')
      : t('altSome', {
          parts: new Intl.ListFormat(locale).format(stained.map(({ craft }) => t(`part.${craft}`))),
        })
  const states = Object.fromEntries(
    HAND_CRAFTS.map((craft) => [craft, parts.find((p) => p.craft === craft)?.state ?? 'empty']),
  ) as Record<Craft, PartState>

  return (
    <div className="mx-auto grid max-w-[1180px] md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:grid-rows-[auto_1fr]">
      <div className="text-center md:col-start-2 md:pl-10 md:text-left lg:pl-14">{heading}</div>
      <div className="relative z-1 mx-auto -mb-16 w-full max-w-[372px] md:col-start-1 md:row-span-2 md:row-start-1 md:mr-[-13%] md:mb-0 md:max-w-[540px] md:self-center">
        <HandArt
          label={label}
          states={states}
          dripping={dripping}
          active={active}
          onPoint={setActive}
          onPick={(craft) => links.current.get(craft)?.focus()}
        />
      </div>
      <div className="mm-glass mm-glass--panel flex flex-col justify-center px-3 pt-[76px] pb-4 md:col-start-2 md:mt-6 md:py-7 md:pr-6 md:pl-[17%]">
        <ul aria-label={t('partsLabel')} className="grid grid-cols-2 gap-1 md:gap-2">
          {parts.map(({ craft, state, href }) => (
            <li key={craft} className="last:odd:col-span-2">
              <Link
                ref={(link) => {
                  if (link) links.current.set(craft, link)
                  return () => void links.current.delete(craft)
                }}
                href={href}
                onPointerEnter={() => setActive(craft)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(craft)}
                onBlur={() => setActive(null)}
                style={getDripStyle(craft, dripping)}
                className={`mm-stain hand-tile h-full max-md:px-3 ${state === 'stained' ? '' : 'mm-stain--empty'} ${state === 'booked' ? 'hand-tile--booked' : ''} ${craft === active ? 'hand-tile--active' : ''} ${dripping.includes(craft) ? 'hand-tile--new' : ''}`}
              >
                <i />
                <span>
                  {tCrafts(craft)}
                  <span className="block text-sm font-medium">
                    {state === 'stained' && t(`part.${craft}`)}
                    {state === 'booked' && t('booked')}
                    {(state === 'empty' || state === 'next') && t('notYet')}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {children}
      </div>
    </div>
  )
}
