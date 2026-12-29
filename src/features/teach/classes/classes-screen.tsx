import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/ui/icon'
import { Link } from '@/i18n/navigation'
import { TeachFrame } from '../teach-frame'
import type { OwnClass } from './queries'
import { StatusTags } from './status-tag'

type ClassesScreenProps = { house: string; classes: readonly OwnClass[] }

export function ClassesScreen({ house, classes }: ClassesScreenProps) {
  const t = useTranslations('classes')

  return (
    <TeachFrame title={t('title')} lead={house} backHref="/teach/house" current="house">
      <div className="flex max-w-[820px] flex-col items-start gap-5">
        <Link href="/teach/classes/new" className="mm-btn">
          <Icon name="plus" />
          {t('create')}
        </Link>
        {classes.length === 0 ? (
          <p className="mm-note w-full">{t('none')}</p>
        ) : (
          <ul className="flex w-full flex-col gap-3">
            {classes.map((item) => (
              <li key={item.id}>
                <ClassRow item={item} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </TeachFrame>
  )
}

function ClassRow({ item }: { item: OwnClass }) {
  const t = useTranslations('classes')
  const { id, title, photo, isOpen, status, reason } = item

  return (
    <Link href={`/teach/classes/${id}`} className="mm-row">
      {photo ? (
        <Image
          src={photo}
          alt=""
          width={84}
          height={84}
          className="size-[72px] flex-none rounded-(--radius-m) object-cover"
        />
      ) : (
        <span className="size-[72px] flex-none rounded-(--radius-m) bg-primary-soft" />
      )}
      <span className="mm-row__main wrap-anywhere">
        {title || t('untitled')}
        <StatusTags isOpen={isOpen} status={status} />
        {status === 'returned' && reason && <small>{reason}</small>}
      </span>
      <Icon name="next" size={20} />
    </Link>
  )
}
