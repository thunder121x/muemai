'use client'

import { useTranslations } from 'next-intl'
import { useState, useTransition, type SubmitEvent } from 'react'
import { FormError } from '@/features/auth/form-error'
import { useRouter } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'
import { sendReview } from './actions'
import { Star } from './stars'
import { MAX_BODY, RATINGS, REVIEW_TAGS, type ReviewTag } from './tags'

type ReviewFormProps = { bookingId: string; houseSlug: string }

export function ReviewForm({ bookingId, houseSlug }: ReviewFormProps) {
  const t = useTranslations('review')
  const router = useRouter()
  const [rating, setRating] = useState(0)
  const [tags, setTags] = useState<readonly ReviewTag[]>([])
  const [body, setBody] = useState('')
  const [error, setError] = useState<'needRating' | 'failed'>()
  const [isPending, startTransition] = useTransition()

  const submit = (event: SubmitEvent) => {
    event.preventDefault()
    if (rating === 0) return setError('needRating')

    startTransition(async () => {
      setError(undefined)
      const result = await sendReview({ bookingId, rating, tags, body }).catch((cause: unknown) => {
        console.error('Could not reach the server', cause)
        return 'failed' as const
      })
      if (result === 'failed') return setError('failed')
      if (result === 'signedOut') {
        return router.push(withNext('/login', `/tickets/${bookingId}/review`))
      }
      router.replace(result === 'saved' ? `/houses/${houseSlug}/reviews` : '/tickets')
    })
  }

  return (
    <form onSubmit={submit} className="mm-glass mm-glass--panel flex flex-col gap-4 px-5 py-6">
      <StarPicker
        rating={rating}
        choose={(value) => {
          setError(undefined)
          setRating(value)
        }}
      />
      <TagPicker tags={tags} change={setTags} />
      <label className="mm-input">
        {t('body')}
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={MAX_BODY}
          placeholder={t('placeholder')}
        />
      </label>
      <p className="text-base">{t('public')}</p>
      <FormError message={error && t(error)} />
      <button type="submit" disabled={isPending} className="mm-btn">
        {isPending ? t('pending') : t('submit')}
      </button>
    </form>
  )
}

type StarPickerProps = { rating: number; choose: (rating: number) => void }

function StarPicker({ rating, choose }: StarPickerProps) {
  const t = useTranslations('review')

  return (
    <fieldset className="text-center">
      <legend className="title-s mx-auto mb-1.5">{t('rating')}</legend>
      <div className="flex justify-center">
        {RATINGS.toReversed().map((value) => (
          <label
            key={value}
            className="mm-stars relative cursor-pointer rounded-full p-1 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-(--focus)"
          >
            <input
              type="radio"
              name="rating"
              value={value}
              checked={rating === value}
              onChange={() => choose(value)}
              aria-label={t('stars', { count: value })}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
            <Star isOn={value <= rating} size={38} />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

type TagPickerProps = {
  tags: readonly ReviewTag[]
  change: (tags: readonly ReviewTag[]) => void
}

function TagPicker({ tags, change }: TagPickerProps) {
  const t = useTranslations('review')

  return (
    <fieldset>
      <legend className="sr-only">{t('tagsLabel')}</legend>
      <div className="flex flex-wrap justify-center gap-2">
        {REVIEW_TAGS.map((tag) => {
          const isOn = tags.includes(tag)
          return (
            <button
              key={tag}
              type="button"
              aria-pressed={isOn}
              onClick={() => change(isOn ? tags.filter((other) => other !== tag) : [...tags, tag])}
              className="mm-chip rounded-full bg-surface-raised aria-pressed:bg-(--primary) aria-pressed:text-(--on-primary)"
            >
              {t(tag)}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
