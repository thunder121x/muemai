import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/icon'
import { getSearchPath } from '@/features/search/filters'
import { CRAFT_ART } from '@/features/workshops/crafts'
import { Link } from '@/i18n/navigation'
import { formatRoundStart } from '@/lib/format'
import type { Suggestion } from './queries'

const ART_SIZE = 84

type NextFingersProps = {
  suggestions: readonly Suggestion[]
  /** Nothing tried or booked yet, so no finger comes before another. */
  isFirst: boolean
}

/** The clean parts of the hand, the one with the soonest class first. */
export function NextFingers({ suggestions, isFirst }: NextFingersProps) {
  const t = useTranslations('hand')
  const tCrafts = useTranslations('crafts')
  const locale = useLocale()
  const [first] = suggestions
  if (!first) return null

  return (
    <section>
      <h2 className="title-m mb-4 text-balance">
        {isFirst ? t('suggestFirst') : t(`suggest.${first.craft}`)}
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        {suggestions.map(({ craft, nextAt }) => (
          <li key={craft}>
            <Link href={getSearchPath({ craft })} className="mm-row h-full">
              <Image src={CRAFT_ART[craft]} alt="" width={ART_SIZE} height={ART_SIZE} />
              <span className="mm-row__main">
                {tCrafts(craft)}
                <small>{t(`lands.${craft}`)}</small>
                <small>
                  {nextAt ? t('nextAt', { date: formatRoundStart(nextAt, locale) }) : t('noRound')}
                </small>
              </span>
              <Icon name="next" size={20} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
