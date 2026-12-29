'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { TextField } from '@/components/ui/text-field'
import { FormError } from '@/features/auth/form-error'
import { useErrorText } from '@/features/auth/use-error-text'
import { PayWith } from '@/features/wallet/pay-with'
import { usePayment } from '@/features/wallet/use-payment'
import { useRouter } from '@/i18n/navigation'
import { formatBaht } from '@/lib/format'
import { withNext } from '@/lib/safe-redirect'
import { submitGuests } from './actions'
import { GuestFields } from './guest-fields'
import { guestsSchema, type GuestsInput, type GuestsValues } from './schemas'

type GuestsFormProps = {
  bookingId: string
  defaultValues: GuestsInput
  totalSatang: number
  balanceSatang: number
  isWalletFirst: boolean
  /** Written on the server: the person who books, and what they are booking. */
  booker: ReactNode
  summary: ReactNode
}

function connectionLost(error: unknown) {
  console.error('Could not reach the server', error)
  return 'failed' as const
}

export function GuestsForm(props: GuestsFormProps) {
  const { bookingId, defaultValues, totalSatang, booker, summary } = props
  const t = useTranslations('checkout')
  const errorText = useErrorText()
  const router = useRouter()
  const { register, handleSubmit, setError, formState } = useForm<
    GuestsInput,
    unknown,
    GuestsValues
  >({ resolver: zodResolver(guestsSchema), defaultValues })
  const { errors, isSubmitting } = formState
  const page = `/checkout/${bookingId}`
  const payment = usePayment(props)

  async function pay() {
    const problem = await payment.pay()
    if (problem) setError('root', { message: problem })
  }

  async function save(values: GuestsValues) {
    const result = await submitGuests(bookingId, values).catch(connectionLost)

    if (result === 'saved') return pay()
    if (result === 'signedOut') return router.push(withNext('/login', page))
    // The page itself explains that the time is up.
    if (result === 'expired') return router.refresh()
    // The group size may have changed in another tab.
    if (result === 'invalid') router.refresh()
    setError('root', { message: 'guestsFailed' })
  }

  const submit = (
    <button type="submit" disabled={isSubmitting} className="mm-btn lg:w-full">
      {isSubmitting ? t('pending') : payment.label}
    </button>
  )

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit(save)}
      className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(340px,380px)] lg:items-start lg:gap-8"
    >
      <aside className="mm-glass flex flex-col gap-4 rounded-(--radius-l) p-4 lg:order-last lg:rounded-(--radius-xl) lg:p-[26px]">
        {summary}
        <div className="hidden flex-col gap-4 lg:flex">
          <FormError message={errorText(errors.root)} />
          {submit}
        </div>
      </aside>

      <div className="flex min-w-0 flex-col gap-4">
        {booker}
        {defaultValues.guests.map((_, index) => (
          <GuestFields key={index} index={index} register={register} errors={errors} />
        ))}
        <section className="rounded-(--radius-l) bg-surface p-4 md:p-6">
          <h2 className="title-s mb-3">{t('noteTitle')}</h2>
          <TextField
            label={t('noteLabel')}
            placeholder={t('noteHint')}
            error={errorText(errors.note)}
            {...register('note')}
          />
        </section>
        <PayWith payment={payment} />
      </div>

      <div className="fixed inset-x-4 bottom-[max(18px,env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-xl flex-col gap-2 lg:hidden">
        <FormError message={errorText(errors.root)} />
        <div className="mm-glass flex items-center justify-between gap-3 py-2.5 pr-2.5 pl-6">
          <span className="title-s">{formatBaht(totalSatang)}</span>
          {submit}
        </div>
      </div>
    </form>
  )
}
