import { useTranslations } from 'next-intl'
import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { TextField } from '@/components/ui/text-field'
import { useErrorText } from '@/features/auth/use-error-text'
import type { GuestsInput } from './schemas'

type GuestFieldsProps = {
  /** Counted from 0. The person who books is number 1, so the first guest is number 2. */
  index: number
  register: UseFormRegister<GuestsInput>
  errors: FieldErrors<GuestsInput>
}

export function GuestFields({ index, register, errors }: GuestFieldsProps) {
  const t = useTranslations('checkout')
  const errorText = useErrorText()
  const guestErrors = errors.guests?.[index]

  return (
    <fieldset className="rounded-(--radius-l) bg-surface p-4 md:p-6">
      <legend className="title-s float-left mb-4 w-full">
        {t('guest', { number: index + 2 })}
      </legend>
      <div className="clear-both grid gap-4 sm:grid-cols-2">
        <TextField
          label={t('guestName')}
          placeholder={t('guestNameHint')}
          autoComplete="off"
          error={errorText(guestErrors?.name)}
          {...register(`guests.${index}.name`)}
        />
        <TextField
          label={t('guestPhone')}
          placeholder={t('guestPhoneHint')}
          type="tel"
          autoComplete="off"
          error={errorText(guestErrors?.phone)}
          {...register(`guests.${index}.phone`)}
        />
      </div>
    </fieldset>
  )
}
