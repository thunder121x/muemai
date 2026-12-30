import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { SiteHeader } from '@/components/layout/site-header'
import { getPlace } from '@/features/booking/place'
import { Link } from '@/i18n/navigation'
import { formatRoundStart } from '@/lib/format'
import { withNext } from '@/lib/safe-redirect'
import { AcceptButton } from './accept-button'
import type { Transfer } from './transfer'

type AcceptScreenProps = { transfer: Transfer; token: string; userId: string | undefined }

export function AcceptScreen({ transfer, token, userId }: AcceptScreenProps) {
  const t = useTranslations('accept')
  const tWorkshop = useTranslations('workshop')
  const locale = useLocale()
  const { senderName, ownerId, people, startsAt, workshop } = transfer
  const page = `/tickets/accept/${token}`

  return (
    <div className="mm-scene min-h-page pb-10">
      <SiteHeader />
      <main id="main" className="gutter pt-4 text-center">
        <Image
          src="/brand/art/ticket.png"
          alt=""
          width={300}
          height={300}
          preload
          className="mx-auto -mb-[84px] block"
        />
        <section className="mm-glass mm-glass--panel mx-auto max-w-[560px] px-[22px] py-7 md:p-9">
          <h1 className="title-l wrap-anywhere">{t('title', { name: senderName })}</h1>
          <p className="title-s mt-3">{workshop.title}</p>
          <p className="mb-5">
            {formatRoundStart(startsAt, locale)} · {tWorkshop('people', { count: people })}
            <br />
            {getPlace(workshop)}
          </p>
          {userId === ownerId && <p className="mm-note text-left">{t('own')}</p>}
          {userId && userId !== ownerId && <AcceptButton token={token} />}
          {!userId && (
            <div className="flex flex-col gap-2.5">
              <Link href={withNext('/login', page)} className="mm-btn">
                {t('signIn')}
              </Link>
              <Link href={withNext('/signup', page)} className="mm-btn mm-btn--soft">
                {t('signUp')}
              </Link>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
