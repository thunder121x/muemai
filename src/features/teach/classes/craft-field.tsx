import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useId } from 'react'
import { CRAFT_ART, CRAFTS, type Craft } from '@/features/workshops/crafts'

type CraftFieldProps = {
  craft: Craft | ''
  /** An open class keeps its craft, because learners already have its colour. */
  isFixed: boolean
  error?: string
  onPick: (craft: Craft) => void
}

export function CraftField({ craft, isFixed, error, onPick }: CraftFieldProps) {
  const t = useTranslations()
  const id = useId()

  return (
    <div
      role="group"
      aria-labelledby={id}
      aria-describedby={error || isFixed ? `${id}-note` : undefined}
      className="flex flex-col gap-2"
    >
      <span id={id} className="label">
        {t('classes.craft')}
      </span>
      <div className="grid grid-cols-3 gap-2">
        {CRAFTS.filter((name) => !isFixed || name === craft).map((name) => (
          <button
            key={name}
            type="button"
            name="craft"
            aria-pressed={name === craft}
            disabled={isFixed}
            onClick={() => onPick(name)}
            className="mm-pick not-first:last:nth-[3n+1]:col-span-3 flex-col gap-0.5 px-1 pt-2 pb-2.5 text-center text-base"
          >
            <Image src={CRAFT_ART[name]} alt="" width={58} height={58} />
            {t(`crafts.${name}`)}
          </button>
        ))}
      </div>
      {error && (
        <p id={`${id}-note`} className="mm-note mm-note--danger">
          {error}
        </p>
      )}
      {isFixed && (
        <p id={`${id}-note`} className="text-base text-ink-muted">
          {t('classes.craftFixed')}
        </p>
      )}
    </div>
  )
}
