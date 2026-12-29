import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/icon'
import { CRAFT_ART } from '@/features/workshops/crafts'
import { Link } from '@/i18n/navigation'
import { formatBaht, formatDay, formatMonth, formatWeekday } from '@/lib/format'
import { TeachFrame } from '../teach-frame'
import type { Income } from './queries'

type IncomeScreenProps = { house: string; income: Income; now: Date }

export function IncomeScreen({ house, income, now }: IncomeScreenProps) {
  const t = useTranslations('income')
  const locale = useLocale()
  const { monthStart, previousMonth, nextMonth, classes, people } = income
  const { earnedSatang, feeSatang, ownSatang } = income

  return (
    <TeachFrame title={t('title')} lead={house} art="/brand/art/coin.png" current="income">
      <section className="mm-glass mm-glass--panel flex flex-col gap-2.5 p-5 md:p-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="title-m">{formatMonth(monthStart, locale, now)}</h2>
          <nav aria-label={t('months')} className="flex gap-2">
            {previousMonth && (
              <Link
                href={`/teach/income?month=${previousMonth}`}
                aria-label={t('previous')}
                className="mm-round bg-surface-raised"
              >
                <Icon name="back" />
              </Link>
            )}
            {nextMonth && (
              <Link
                href={`/teach/income?month=${nextMonth}`}
                aria-label={t('next')}
                className="mm-round bg-surface-raised"
              >
                <Icon name="next" />
              </Link>
            )}
          </nav>
        </div>
        <dl className="flex flex-col gap-2.5">
          <div className="flex items-baseline justify-between gap-3">
            <dt>{t('earned', { count: people })}</dt>
            <dd className="label whitespace-nowrap">{formatBaht(earnedSatang)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt>{t('fee')}</dt>
            <dd className="label whitespace-nowrap">
              {feeSatang > 0 && '−'}
              {formatBaht(feeSatang)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3 border-t border-(--border) pt-2.5">
            <dt className="label">{t('own')}</dt>
            <dd className="font-(family-name:--font-display) text-[36px] leading-[1.4] font-medium whitespace-nowrap md:text-[48px]">
              {formatBaht(ownSatang)}
            </dd>
          </div>
        </dl>
      </section>
      <h2 className="title-m mt-2">{t('classes')}</h2>
      {classes.length === 0 && <p className="mm-note">{t('none')}</p>}
      <ul className="flex flex-col gap-2.5">
        {classes.map((item) => (
          <ClassRow key={item.id} item={item} />
        ))}
      </ul>
    </TeachFrame>
  )
}

function ClassRow({ item }: { item: Income['classes'][number] }) {
  const t = useTranslations('income')
  const tWorkshop = useTranslations('workshop')
  const locale = useLocale()
  const { title, craft, startsAt, people, earnedSatang, hasLateCancellation } = item
  const day = `${formatWeekday(startsAt, locale)} ${formatDay(startsAt, locale)}`

  return (
    <li className="mm-row">
      <Image src={CRAFT_ART[craft]} alt="" width={56} height={56} />
      <span className="mm-row__main wrap-anywhere">
        {title}
        <small>
          {day}
          {people > 0 && ` · ${tWorkshop('people', { count: people })}`}
        </small>
        {hasLateCancellation && <small>{t('lateCancellation')}</small>}
      </span>
      <span className="title-s whitespace-nowrap">{formatBaht(earnedSatang)}</span>
    </li>
  )
}
