import { useTranslations } from 'next-intl'
import type { WorkshopDetail } from '../queries'
import { Fact } from './fact'
import { RoundTime } from './round-time'

export function WorkshopFacts({ house }: Pick<WorkshopDetail, 'house'>) {
  const t = useTranslations('workshop')

  return (
    <ul className="flex gap-2 md:gap-4">
      <RoundTime />
      <Fact art="pin" label={house.district} detail={house.province} />
      <Fact
        art="house"
        label={house.name}
        detail={house.teachesInEnglish ? t('teachesBoth') : t('teachesThai')}
      />
    </ul>
  )
}
