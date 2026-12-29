'use client'

import { useTranslations } from 'next-intl'
import { useRef, useState, type FormEvent } from 'react'
import { TextArea } from '@/components/ui/text-area'
import { FormError } from '@/features/auth/form-error'
import { sendReply } from '@/features/reviews/actions'
import type { Review } from '@/features/reviews/queries'
import { ReviewCard } from '@/features/reviews/review-card'
import { MAX_REPLY } from '@/features/reviews/tags'
import { useRouter } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'

type WaitingReviewsProps = { house: string; reviews: readonly Review[]; total: number }

export function WaitingReviews({ house, reviews, total }: WaitingReviewsProps) {
  const t = useTranslations('teachHouse')
  const heading = useRef<HTMLHeadingElement>(null)
  const [hasReplied, setHasReplied] = useState(false)

  // The answered review leaves the list, and its form with it.
  function onReplied(form: HTMLFormElement) {
    setHasReplied(true)
    // Someone who is already writing the next reply is left alone.
    const { activeElement } = document
    const isElsewhere = activeElement !== document.body && !form.contains(activeElement)
    if (!isElsewhere) heading.current?.focus()
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 ref={heading} tabIndex={-1} className="title-s mt-2.5 outline-none">
        {t('waiting')}
      </h2>
      <p role="status" className={hasReplied ? 'mm-note' : 'sr-only'}>
        {hasReplied && t('replied')}
      </p>
      {total === 0 && !hasReplied && <p className="mm-note">{t('allAnswered')}</p>}
      {reviews.map((review) => (
        <ReviewCard key={review.id} review={review} house={house}>
          <ReplyForm review={review} onReplied={onReplied} onStart={() => setHasReplied(false)} />
        </ReviewCard>
      ))}
      {total > reviews.length && (
        <p className="text-base">{t('more', { count: total - reviews.length })}</p>
      )}
    </section>
  )
}

type ReplyFormProps = {
  review: Review
  onStart: () => void
  onReplied: (form: HTMLFormElement) => void
}

function ReplyForm({ review, onStart, onReplied }: ReplyFormProps) {
  const t = useTranslations('teachHouse')
  const router = useRouter()
  const [body, setBody] = useState('')
  const [error, setError] = useState<'needReply' | 'closed' | 'failed'>()
  const [isBusy, setIsBusy] = useState(false)

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    if (!body.trim()) {
      setError('needReply')
      form.querySelector('textarea')?.focus()
      return
    }
    onStart()
    setError(undefined)
    setIsBusy(true)
    const result = await sendReply({ reviewId: review.id, body }).catch((cause: unknown) => {
      console.error('Could not reach the server', cause)
      return 'failed' as const
    })
    if (result === 'saved') return onReplied(form)
    if (result === 'signedOut') return router.push(withNext('/login', '/teach/house'))
    setError(result)
    setIsBusy(false)
  }

  return (
    <form
      method="post"
      onSubmit={send}
      noValidate
      className="mt-1.5 flex flex-col items-start gap-2.5 [&>.mm-input]:w-full"
    >
      <TextArea
        label={t('reply', { name: review.name })}
        placeholder={t('replyPlaceholder')}
        hint={t('replyHint')}
        maxLength={MAX_REPLY}
        value={body}
        readOnly={isBusy}
        error={error === 'needReply' ? t(error) : undefined}
        onChange={({ target }) => setBody(target.value)}
      />
      <FormError message={error && error !== 'needReply' ? t(error) : undefined} />
      <button type="submit" disabled={isBusy} className="mm-btn mm-btn--s">
        {isBusy ? t('sending') : t('send')}
      </button>
    </form>
  )
}
