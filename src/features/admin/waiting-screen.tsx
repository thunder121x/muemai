import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { WideScreen } from '@/components/layout/wide-screen'
import { Link } from '@/i18n/navigation'
import { formatBaht } from '@/lib/format'
import { DecisionForm } from './decision-form'
import type { WaitingClass } from './review-class'

export function WaitingScreen({ classes }: { classes: readonly WaitingClass[] }) {
  const t = useTranslations('admin')

  return (
    <WideScreen title={t('title')} backHref="/account">
      {classes.length === 0 ? (
        <p className="mm-note max-w-[820px]">{t('none')}</p>
      ) : (
        <ul className="flex max-w-[960px] flex-col gap-6">
          {classes.map((item) => (
            <li key={item.revision}>
              <WaitingCard item={item} />
            </li>
          ))}
        </ul>
      )}
    </WideScreen>
  )
}

function WaitingCard({ item }: { item: WaitingClass }) {
  const t = useTranslations()
  const { id, revision, house, openSlug, ready } = item
  const facts = [
    house,
    t(`crafts.${ready.craft}`),
    formatBaht(ready.priceSatang),
    t('admin.hours', { hours: ready.durationMinutes / 60 }),
    t('admin.seats', { count: ready.groupSize }),
    ready.isBeginnerFriendly && t('workshop.beginner'),
    ready.isSoloFriendly && t('workshop.solo'),
  ].filter(Boolean)

  return (
    <article className="mm-glass mm-glass--panel grid items-start gap-5 p-[clamp(16px,3vw,28px)] md:grid-cols-[300px_minmax(0,1fr)]">
      <figure>
        <Image
          src={ready.imagePath}
          alt={ready.imageAltTh}
          width={600}
          height={450}
          sizes="(min-width: 768px) 300px, 100vw"
          className="aspect-4/3 w-full rounded-(--radius-l) object-cover"
        />
        <figcaption className="mt-2 text-base">
          {ready.imageAltTh}
          {ready.imageAltEn !== ready.imageAltTh && <span lang="en"> · {ready.imageAltEn}</span>}
        </figcaption>
      </figure>
      <div className="flex min-w-0 flex-col gap-4 wrap-anywhere">
        <div>
          <h2 className="title-s">{ready.titleTh}</h2>
          <p>{facts.join(' · ')}</p>
        </div>
        {openSlug && (
          <p className="mm-note">
            <span>
              {t('admin.isChange')}{' '}
              <Link href={`/workshops/${openSlug}`} className="font-semibold underline">
                {t('admin.seeOpen')}
              </Link>
            </span>
          </p>
        )}
        <Words lang="th" text={ready.descriptionTh} items={ready.includedTh} />
        {(ready.titleEn !== ready.titleTh ||
          ready.descriptionEn !== ready.descriptionTh ||
          ready.includedEn.join() !== ready.includedTh.join()) && (
          <Words
            lang="en"
            title={ready.titleEn}
            text={ready.descriptionEn}
            items={ready.includedEn}
          />
        )}
        <DecisionForm id={id} revision={revision} title={ready.titleTh} />
      </div>
    </article>
  )
}

type WordsProps = { lang: string; title?: string; text: string; items: readonly string[] }

function Words({ lang, title, text, items }: WordsProps) {
  return (
    <div lang={lang}>
      {title && <h3 className="font-semibold">{title}</h3>}
      <p className="whitespace-pre-line">{text}</p>
      <ul className="mt-1 list-disc pl-5">
        {items.map((item, position) => (
          <li key={position}>{item}</li>
        ))}
      </ul>
    </div>
  )
}
