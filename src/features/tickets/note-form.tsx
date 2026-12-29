'use client'

import { useTranslations } from 'next-intl'
import { useState, type FormEvent } from 'react'
import { TextArea } from '@/components/ui/text-area'
import { FormError } from '@/features/auth/form-error'
import { MAX_NOTE } from '@/features/booking/schemas'
import { useRouter } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'
import { sendNote } from './actions'

export function NoteForm({ bookingId, note }: { bookingId: string; note: string }) {
  const t = useTranslations('ticket')
  const router = useRouter()
  const [text, setText] = useState(note)
  const [result, setResult] = useState<'saved' | 'closed' | 'failed'>()
  const [isBusy, setIsBusy] = useState(false)

  async function save(event: FormEvent) {
    event.preventDefault()
    setIsBusy(true)
    setResult(undefined)
    const answer = await sendNote({ bookingId, note: text }).catch((error: unknown) => {
      console.error('Could not reach the server', error)
      return 'failed' as const
    })
    setIsBusy(false)
    if (answer === 'signedOut') return router.push(withNext('/login', `/tickets/${bookingId}`))
    setResult(answer)
  }

  return (
    <form
      method="post"
      onSubmit={save}
      noValidate
      className="flex flex-col items-start gap-3 rounded-(--radius-l) bg-surface px-4 py-[18px] [&>.mm-input]:w-full"
    >
      <TextArea
        label={t('note')}
        hint={t('noteHint')}
        readOnly={isBusy}
        maxLength={MAX_NOTE}
        value={text}
        onChange={({ target }) => {
          setText(target.value)
          setResult(undefined)
        }}
      />
      <FormError message={result && result !== 'saved' ? t(`note_${result}`) : undefined} />
      <div className="flex items-center gap-3">
        <button type="submit" disabled={isBusy} className="mm-btn mm-btn--soft mm-btn--s">
          {isBusy ? t('noteSaving') : t('noteSave')}
        </button>
        <p role="status" className="font-semibold">
          {result === 'saved' && t('noteSaved')}
        </p>
      </div>
    </form>
  )
}
