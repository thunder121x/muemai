import { useTranslations } from 'next-intl'
import type { ProposalStatus } from './queries'

const LOOK: Readonly<Record<ProposalStatus, string>> = {
  draft: 'bg-primary-soft text-on-primary-soft',
  waiting: 'mm-tag--warning',
  returned: 'mm-tag--danger',
}

type StatusTagsProps = { isOpen: boolean; status: ProposalStatus | null }

/** An open class can also have a change that is not approved yet. */
export function StatusTags({ isOpen, status }: StatusTagsProps) {
  const t = useTranslations('classes')

  return (
    <span className="flex flex-wrap gap-1.5">
      {isOpen && <span className="mm-tag mm-tag--success">{t('open')}</span>}
      {status && (
        <span className={`mm-tag ${LOOK[status]}`}>
          {isOpen ? t(`change_${status}`) : t(`status_${status}`)}
        </span>
      )}
    </span>
  )
}
