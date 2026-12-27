import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { getSearchPath } from './filters'
import type { WaysOut } from './queries'

/** Offers only wider searches that find something, so no button leads to another empty page. */
export function NoResults({ anyDay, anyProvince }: WaysOut) {
  const t = useTranslations('search')

  return (
    <div className="mx-auto max-w-[560px] text-center">
      <Image
        src="/brand/art/calendar.png"
        alt=""
        width={290}
        height={290}
        className="relative z-1 mx-auto -mb-[58px]"
      />
      <div className="mm-glass rounded-(--radius-xl) px-5 pt-[66px] pb-6">
        <h3 className="title-m">{t(anyDay ? 'emptyDay' : 'empty')}</h3>
        <p className="mt-1 mb-5">{t(anyDay ? 'emptyDayBody' : 'emptyBody')}</p>
        <div className="flex flex-col gap-2.5">
          {anyDay && (
            <Link href={getSearchPath(anyDay)} className="mm-btn">
              {t('showAnyDay')}
            </Link>
          )}
          {anyProvince && (
            <Link href={getSearchPath(anyProvince)} className="mm-btn mm-btn--soft">
              {t('showAnyProvince')}
            </Link>
          )}
          <Link href="/workshops" className="mm-btn mm-btn--soft">
            {t('clear')}
          </Link>
        </div>
      </div>
    </div>
  )
}
