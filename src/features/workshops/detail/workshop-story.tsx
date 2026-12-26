import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/icon'
import { Link } from '@/i18n/navigation'
import type { WorkshopDetail } from '../queries'
import { RefundSteps } from './refund-steps'

const HEADING = 'title-s mb-2 md:text-[26px] md:leading-[1.4] md:mb-3'

/** What happens on the day, what is provided, who teaches, and what if plans change. */
export function WorkshopStory({ workshop }: { workshop: WorkshopDetail }) {
  const t = useTranslations('workshop')

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      {workshop.description && (
        <section>
          <h2 className={HEADING}>{t('aboutTitle')}</h2>
          <p className="max-w-[640px]">{workshop.description}</p>
        </section>
      )}
      {workshop.included.length > 0 && (
        <section>
          <h2 className={HEADING}>{t('includedTitle')}</h2>
          <ul className="flex flex-col gap-2">
            {workshop.included.map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <span className="text-(--primary)">
                  <Icon name="check" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </section>
      )}
      <Teacher workshop={workshop} />
      <RefundSteps />
    </div>
  )
}

function Teacher({ workshop }: { workshop: WorkshopDetail }) {
  const t = useTranslations('workshop')
  const { house, rounds, isSoloFriendly } = workshop
  const groupSize = Math.max(0, ...rounds.map(({ capacity }) => capacity))

  return (
    <section>
      <h2 className={HEADING}>{t('teacherTitle')}</h2>
      <Link href={`/houses/${house.slug}`} className="mm-row">
        <Image src="/brand/art/house.png" alt="" width={84} height={84} />
        <span className="mm-row__main">
          {house.name}
          <small>
            {groupSize > 0 && t('groupSize', { count: groupSize })}
            {groupSize > 0 && isSoloFriendly && (
              <span className="hidden md:inline"> · {t('solo')}</span>
            )}
          </small>
        </span>
        <span className="mm-btn mm-btn--soft mm-btn--s max-md:hidden">{t('visitHouse')}</span>
        <span className="md:hidden">
          <Icon name="next" size={20} />
        </span>
      </Link>
    </section>
  )
}
