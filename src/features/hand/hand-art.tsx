import Image from 'next/image'
import type { CSSProperties } from 'react'
import type { Craft } from '@/features/workshops/crafts'
import { ART_SIZE, HAND_CRAFTS, POURS } from './fingers'
import { OUTLINES } from './outlines'

/** Several new stains drip one after the other. */
const DRIP_GAP_MS = 520
const FIRST_DRIP_MS = 350
const SIZES = '(min-width: 1024px) 540px, 372px'

export type PartState = 'stained' | 'booked' | 'next' | 'empty'

const percent = (value: number) => `${(value / ART_SIZE) * 100}%`

export function getDripStyle(craft: Craft, dripping: readonly Craft[]) {
  const order = Math.max(0, dripping.indexOf(craft))
  return {
    '--stain': `var(--craft-${craft})`,
    '--delay': `${FIRST_DRIP_MS + order * DRIP_GAP_MS}ms`,
    '--x': percent(POURS[craft].x),
    '--y': percent(POURS[craft].y),
    '--reach': percent(POURS[craft].reach),
  } as CSSProperties
}

type HandArtProps = {
  label: string
  states: Readonly<Record<Craft, PartState>>
  /** Stains that drip on now, in this order. The others are already there. */
  dripping: readonly Craft[]
  active: Craft | null
  onPoint: (craft: Craft | null) => void
  onPick: (craft: Craft) => void
}

/**
 * This person's own hand: a clean one with a layer of paint for each craft they tried.
 * Pointing at a finger is only a shortcut. The list beside it does the same with a keyboard.
 */
export function HandArt({ label, states, dripping, active, onPoint, onPick }: HandArtProps) {
  const [first] = dripping
  const layer = { width: ART_SIZE, height: ART_SIZE, sizes: SIZES }

  return (
    <div
      role="img"
      aria-label={label}
      className={`relative aspect-square ${first ? 'hand-catch' : ''}`}
      style={first && getDripStyle(first, dripping)}
    >
      <Image
        {...layer}
        src="/brand/art/hand-clean.png"
        alt=""
        preload
        className="absolute inset-0 size-full drop-shadow-[0_18px_22px_rgba(117,27,70,0.26)]"
      />
      {HAND_CRAFTS.filter((craft) => states[craft] === 'stained').map((craft) => (
        <Image
          key={craft}
          {...layer}
          src={`/brand/art/stains/${craft}.png`}
          alt=""
          loading="eager"
          className={`absolute inset-0 size-full ${dripping.includes(craft) ? 'hand-paint--new' : ''}`}
          style={getDripStyle(craft, dripping)}
        />
      ))}
      {dripping.map((craft) => (
        <span key={craft} className="hand-drop" style={getDripStyle(craft, dripping)} />
      ))}
      <svg
        viewBox={`0 0 ${ART_SIZE} ${ART_SIZE}`}
        className="absolute inset-0 size-full overflow-visible"
      >
        {HAND_CRAFTS.map((craft) => (
          <path
            key={craft}
            d={OUTLINES[craft]}
            data-craft={craft}
            style={{ '--stain': `var(--craft-${craft})` } as CSSProperties}
            className={`hand-part hand-part--${states[craft]} ${craft === active ? 'hand-part--active' : ''}`}
            onPointerEnter={() => onPoint(craft)}
            onPointerLeave={() => onPoint(null)}
            onClick={() => onPick(craft)}
          />
        ))}
      </svg>
    </div>
  )
}
