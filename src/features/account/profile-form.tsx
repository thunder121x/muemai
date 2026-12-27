'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { TextField } from '@/components/ui/text-field'
import { FormError } from '@/features/auth/form-error'
import { useErrorText } from '@/features/auth/use-error-text'
import { useRouter } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'
import { updateProfile } from './actions'
import { profileSchema, type Profile } from './schemas'

type ProfileFormProps = { profile: Profile; email: string }

export function ProfileForm({ profile, email }: ProfileFormProps) {
  const t = useTranslations('account')
  const tFields = useTranslations('signUp')
  const errorText = useErrorText()
  const router = useRouter()
  const [isSaved, setIsSaved] = useState(false)
  const { register, handleSubmit, setError, reset, formState } = useForm<Profile>({
    resolver: zodResolver(profileSchema),
    defaultValues: profile,
  })
  const { errors, isSubmitting, isDirty } = formState

  async function save(values: Profile) {
    setIsSaved(false)
    const result = await updateProfile(values).catch((error: unknown) => {
      console.error('Could not reach the server', error)
      return 'failed' as const
    })
    if (result === 'signedOut') return router.push(withNext('/login', '/account/profile'))
    if (result === 'failed') return setError('root', { message: 'profileFailed' })
    reset(values)
    setIsSaved(true)
  }

  const fieldProps = (name: keyof Profile) => ({
    error: errorText(errors[name]),
    // Filled in before the page's code has loaded.
    defaultValue: profile[name],
    // Saving puts the saved values back, so typing meanwhile would be lost.
    readOnly: isSubmitting,
    ...register(name),
  })

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit(save)}
      className="mm-glass mm-glass--panel flex flex-col gap-[18px] p-[clamp(20px,3vw,34px)]"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={tFields('firstName')}
          autoComplete="given-name"
          {...fieldProps('firstName')}
        />
        <TextField
          label={tFields('lastName')}
          autoComplete="family-name"
          {...fieldProps('lastName')}
        />
      </div>
      <TextField
        label={tFields('phone')}
        hint={tFields('phoneHint')}
        type="tel"
        autoComplete="tel"
        {...fieldProps('phone')}
      />
      <TextField
        label={tFields('email')}
        hint={t('emailHint')}
        type="email"
        value={email}
        readOnly
        className="border-dashed"
      />
      <FormError message={errorText(errors.root)} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={isSubmitting} className="mm-btn">
          {isSubmitting ? t('saving') : t('save')}
        </button>
        {isDirty && (
          <button
            type="button"
            onClick={() => reset()}
            disabled={isSubmitting}
            className="mm-btn mm-btn--soft"
          >
            {t('cancel')}
          </button>
        )}
        <span role="status" className="font-semibold">
          {isSaved && !isDirty && t('saved')}
        </span>
      </div>
    </form>
  )
}
