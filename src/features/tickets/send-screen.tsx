import { useLocale, useTranslations } from 'next-intl'
import type { BookingDetail } from '@/features/booking/queries'
import { formatRoundStart } from '@/lib/format'
import { PanelScreen } from './panel-screen'
import { TransferLink } from './transfer-link'

const RULES = ['whole', 'once', 'refund'] as const

export function SendScreen({ booking }: { booking: BookingDetail }) {
  const t = useTranslations('send')
  const locale = useLocale()
  const { id, workshop, startsAt, people, hasTransferLink } = booking

  return (
    <PanelScreen title={t('title')}>
      <section className="mm-glass mm-glass--panel flex flex-col gap-4 px-5 py-6 md:p-8">
        <div>
          <h2 className="title-m">{workshop.title}</h2>
          <p className="mt-0.5">{formatRoundStart(startsAt, locale)}</p>
        </div>
        <ul className="flex list-disc flex-col gap-2 pl-5">
          {RULES.map((rule) => (
            <li key={rule}>{t(`rules.${rule}`, { people })}</li>
          ))}
        </ul>
        <TransferLink bookingId={id} title={workshop.title} hasLink={hasTransferLink} />
      </section>
    </PanelScreen>
  )
}
