import Image from 'next/image'
import { useLocale } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { formatBaht, formatRoundStart } from '@/lib/format'
import type { WorkshopSummary } from './queries'

export function WorkshopCard({ workshop }: { workshop: WorkshopSummary }) {
  const locale = useLocale()

  return (
    <article className="mm-card">
      <div className="mm-card__photo">
        <Image
          src={workshop.imagePath}
          alt={workshop.imageAlt}
          width={680}
          height={510}
          sizes="(min-width: 768px) 33vw, 100vw"
        />
        <span className="mm-glass mm-card__price">{formatBaht(workshop.priceSatang)}</span>
      </div>
      <h3 className="mm-card__title">
        <Link href={`/workshops/${workshop.slug}`}>{workshop.title}</Link>
      </h3>
      <p className="mm-card__meta">
        {workshop.house} · {workshop.district} {workshop.province}
        <br />
        <time dateTime={workshop.startsAt.toISOString()}>
          {formatRoundStart(workshop.startsAt, locale)}
        </time>
      </p>
    </article>
  )
}
