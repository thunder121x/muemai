import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { CRAFT_ART, CRAFTS, type Craft } from './crafts'

const DESKTOP_COLUMNS = { 6: 'lg:grid-cols-6', 7: 'lg:grid-cols-7' }

/** Every craft, or every other craft when one is already chosen. */
export function CraftTiles({ except }: { except?: Craft }) {
  const t = useTranslations()

  return (
    <nav
      aria-label={t('home.craftsLabel')}
      className={`grid grid-cols-3 gap-x-2.5 gap-y-8 md:gap-x-4 md:gap-y-11 ${DESKTOP_COLUMNS[except ? 6 : 7]}`}
    >
      {CRAFTS.filter((craft) => craft !== except).map((craft) => (
        <Link
          key={craft}
          href={{ pathname: '/workshops', query: { craft } }}
          className="mm-tile mm-glass rounded-3xl max-lg:last:nth-[3n+1]:col-span-3 md:rounded-(--radius-l)"
        >
          <Image
            src={CRAFT_ART[craft]}
            alt=""
            width={100}
            height={100}
            className="size-[78px] md:-mt-[38px] md:size-[100px]"
          />
          {t(`crafts.${craft}`)}
        </Link>
      ))}
    </nav>
  )
}
