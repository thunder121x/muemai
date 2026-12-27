import { useTranslations } from 'next-intl'
import { WideScreen } from '@/components/layout/wide-screen'
import { isStorageReady } from '@/lib/storage'
import { ClassEditor } from './class-editor'
import { EMPTY_CLASS, type ClassForm } from './class-form'
import type { ProposalStatus } from './queries'

type EditorScreenProps = {
  house: { name: string; district: string; province: string }
  /** Missing for a new class. */
  existing?: {
    id: string
    form: ClassForm
    isOpen: boolean
    status: ProposalStatus | null
    reason: string | null
  }
}

export function EditorScreen({ house, existing }: EditorScreenProps) {
  const t = useTranslations('classes')

  return (
    <WideScreen
      title={existing ? t('edit') : t('create')}
      lead={t('lead')}
      backHref="/teach/classes"
    >
      {existing && <StateNote {...existing} />}
      <ClassEditor
        id={existing?.id}
        form={existing?.form ?? EMPTY_CLASS}
        isOpen={existing?.isOpen}
        place={`${house.name} · ${house.district} ${house.province}`}
        canUpload={isStorageReady}
      />
    </WideScreen>
  )
}

function StateNote({ isOpen, status, reason }: NonNullable<EditorScreenProps['existing']>) {
  const t = useTranslations('classes')
  if (reason) {
    return (
      <p className="mm-note mm-note--warning mb-5 whitespace-pre-line wrap-anywhere">
        {t('returnedNote', { reason })}
      </p>
    )
  }
  const text = status === 'waiting' ? t('waitingNote') : isOpen ? t('openNote') : null
  return text && <p className="mm-note mb-5">{text}</p>
}
