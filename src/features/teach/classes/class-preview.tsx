import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { formatBaht } from '@/lib/format'
import type { ClassForm } from './class-form'

type ClassPreviewProps = { form: ClassForm; place: string }

/** The card learners will see in the search. */
export function ClassPreview({ form, place }: ClassPreviewProps) {
  const t = useTranslations()
  const price = Number(form.priceBaht)

  return (
    <aside className="rounded-(--radius-xl) bg-surface p-[18px] max-lg:hidden">
      <h2 className="label mb-3">{t('classes.preview')}</h2>
      <div className="mm-card">
        <div className="mm-card__photo">
          {form.photo ? (
            <Image src={form.photo} alt={form.photoAlt} width={680} height={510} sizes="300px" />
          ) : (
            <div className="aspect-4/3 bg-primary-soft" />
          )}
          {price > 0 && <span className="mm-glass mm-card__price">{formatBaht(price * 100)}</span>}
        </div>
        <p className="mm-card__title wrap-anywhere">{form.title || t('classes.untitled')}</p>
        <p className="mm-card__meta">{place}</p>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-2">
        {form.isBeginnerFriendly && <span className="mm-tag">{t('workshop.beginner')}</span>}
        {form.isSoloFriendly && (
          <span className="mm-tag bg-primary-soft text-on-primary-soft">{t('workshop.solo')}</span>
        )}
      </div>
    </aside>
  )
}
