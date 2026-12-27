import { useTranslations } from 'next-intl'
import { SiteHeader } from '@/components/layout/site-header'
import { TabBar } from '@/components/layout/tab-bar'
import { getSearchPath } from '@/features/search/filters'
import { Link } from '@/i18n/navigation'
import { HandStage, type StagePart } from './hand-stage'
import { MyClasses } from './my-classes'
import { NextFingers } from './next-fingers'
import type { Hand, HandPart } from './queries'

type HandScreenProps = Hand & { name: string }

export function HandScreen({ name, parts, classes, suggestions }: HandScreenProps) {
  const next = suggestions[0]?.craft
  const isClean = parts.every(({ stain }) => !stain)
  const stageParts = parts.map((part) => toStagePart(part, part.craft === next && !isClean))

  return (
    <>
      <div className="relative">
        {/* On top of the scene, so that main can hold the whole page without the menu. */}
        <div className="absolute inset-x-0 top-0 z-10">
          <SiteHeader />
        </div>
        <main id="main">
          <div className="mm-scene gutter rounded-b-(--radius-xl) pt-20 pb-7 md:pt-[122px] md:pb-14">
            <HandStage parts={stageParts} heading={<Heading name={name} parts={parts} />}>
              <MainButton parts={parts} />
            </HandStage>
          </div>
          <div className="gutter pt-9 pb-[130px] md:pt-14 md:pb-20">
            <div className="mx-auto grid max-w-[1180px] gap-11 md:gap-14">
              {suggestions.length > 0 && (
                <NextFingers suggestions={suggestions} isFirst={isClean && classes.length === 0} />
              )}
              {classes.length > 0 && <MyClasses classes={classes} />}
            </div>
          </div>
        </main>
      </div>
      <TabBar current="hand" />
    </>
  )
}

function toStagePart({ craft, stain, booking }: HandPart, isNext: boolean): StagePart {
  if (stain) {
    const { bookingId, appearedAt, isNew } = stain
    return {
      craft,
      state: 'stained',
      href: `/workshops/${stain.slug}`,
      newStain: isNew ? { bookingId, appearedAt } : undefined,
    }
  }
  if (booking) return { craft, state: 'booked', href: `/checkout/${booking.id}` }
  return { craft, state: isNext ? 'next' : 'empty', href: getSearchPath({ craft }) }
}

const getNewStains = (parts: readonly HandPart[]) =>
  parts.flatMap(({ stain }) => (stain?.isNew ? [stain] : []))

function Heading({ name, parts }: Pick<HandScreenProps, 'name' | 'parts'>) {
  const t = useTranslations('hand')
  const fresh = getNewStains(parts)
  const [only] = fresh
  const count = parts.filter(({ stain }) => stain).length

  const getLine = () => {
    if (fresh.length > 1) return t('newMany', { count: fresh.length })
    if (only) return t(`dripped.${only.craft}`, { title: only.title })
    if (count === 0) return t('countNone')
    if (count === parts.length) return t('countAll')
    return t('count', { count, total: parts.length })
  }

  return (
    <>
      <h1 className="title-l text-balance break-words text-on-hero md:text-[clamp(38px,4.8vw,64px)] md:leading-[1.35]">
        {only ? t('newTitle') : t('title', { name })}
      </h1>
      <p className="body-l text-balance text-on-hero">{getLine()}</p>
    </>
  )
}

/** Right after a class, telling others about it comes before looking for the next one. */
function MainButton({ parts }: Pick<HandScreenProps, 'parts'>) {
  const t = useTranslations('hand')
  const review = getNewStains(parts).find(({ canReview }) => canReview)
  const count = parts.filter(({ stain }) => stain).length
  const find = count === 0 ? 'findFirst' : count === parts.length ? 'findMore' : 'findNext'

  return (
    <div className="mt-4 flex flex-wrap gap-2 md:mt-5 md:px-4">
      {review && (
        <Link href={`/tickets/${review.bookingId}/review`} className="mm-btn max-md:w-full">
          {t('review')}
        </Link>
      )}
      <Link
        href="/workshops"
        className={`mm-btn whitespace-normal text-center max-md:w-full ${review ? 'mm-btn--soft' : ''}`}
      >
        {t(find)}
      </Link>
    </div>
  )
}
