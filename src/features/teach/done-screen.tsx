import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { FinishButton } from './finish-button'
import { countPresent, type Attendance } from './queries'

const ART_SIZE = 320

/** Before giving out the color, one last look at how many people came. */
export function DoneScreen({ round }: { round: Attendance }) {
  const t = useTranslations('teach')
  const { id, title, craft, bookings } = round
  const { present } = countPresent(round)
  // Guests have no account, so only people who booked have a hand here.
  const hands = bookings.filter(({ isPresent }) => isPresent).length

  return (
    <main
      id="main"
      className="mm-scene flex min-h-page flex-col justify-center px-4 pt-[60px] pb-10"
    >
      <Image
        src="/brand/art/hand-full.png"
        alt=""
        width={ART_SIZE}
        height={ART_SIZE}
        preload
        className="relative mx-auto -mb-[70px] block"
      />
      <section className="mm-glass mm-glass--panel mx-auto w-full max-w-[480px] px-[22px] pt-[30px] pb-6 text-center">
        <h1 className="title-l">{t('doneTitle')}</h1>
        <p className="body-l mt-1 mb-5 wrap-anywhere">
          {present > 0 ? t('cameToday', { title, count: present }) : t('finish_nobody')}
        </p>
        {hands > 0 && (
          <div className="mm-row mb-4 bg-surface-raised text-left">
            <span
              aria-hidden
              className="size-[38px] flex-none rounded-[50%_46%_54%_48%] shadow-[inset_0_4px_5px_rgb(255_255_255/0.55)]"
              style={{ background: `var(--craft-${craft})` }}
            />
            <span className="mm-row__main">
              {t(`color.${craft}`)}
              <small>{t('thenReview')}</small>
            </span>
          </div>
        )}
        <div className="flex flex-col gap-2.5">
          {present > 0 && <FinishButton roundId={id} />}
          <Link href={`/teach/${id}`} className={`mm-btn ${present > 0 ? 'mm-btn--soft' : ''}`}>
            {t('backToList')}
          </Link>
        </div>
      </section>
    </main>
  )
}
