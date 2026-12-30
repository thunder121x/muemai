'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useForm } from 'react-hook-form'
import { TextField } from '@/components/ui/text-field'
import { Link, useRouter } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'
import { authClient } from './auth-client'
import { callAuth, getFormErrorKey } from './call-auth'
import { FormError } from './form-error'
import { signUpSchema, type SignUpInput, type SignUpValues } from './schemas'
import { TermsField } from './terms-field'
import { useErrorText } from './use-error-text'

const EMAIL_TAKEN_CODES: ReadonlySet<string | undefined> = new Set([
  'USER_ALREADY_EXISTS',
  'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
])

export function SignUpForm({ next }: { next: string }) {
  const t = useTranslations('signUp')
  const demo = useTranslations('demo')
  const errorText = useErrorText()
  const router = useRouter()
  const { register, handleSubmit, setError, formState } = useForm<
    SignUpInput,
    unknown,
    SignUpValues
  >({ resolver: zodResolver(signUpSchema) })
  const { errors, isSubmitting } = formState

  async function signUp({ firstName, ...values }: SignUpValues) {
    const body = { ...values, name: firstName }
    const error = await callAuth(() => authClient.signUp.email(body))

    if (!error) {
      router.replace(next)
      router.refresh()
      return
    }
    if (EMAIL_TAKEN_CODES.has(error.code)) {
      setError('email', { message: 'emailTaken' }, { shouldFocus: true })
      return
    }
    setError('root', { message: getFormErrorKey(error, 'signUpFailed') })
  }

  const fieldProps = (name: keyof SignUpInput) => ({
    error: errorText(errors[name]),
    ...register(name),
  })

  return (
    <form
      // Until JavaScript loads, a plain submit must not put the password in the address bar.
      method="post"
      noValidate
      onSubmit={handleSubmit(signUp)}
      className="flex flex-col gap-4"
    >
      <h2 className="title-m">{t('title')}</h2>
      <p className="mm-note">{demo('signUp')}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t('firstName')} autoComplete="given-name" {...fieldProps('firstName')} />
        <TextField label={t('lastName')} autoComplete="family-name" {...fieldProps('lastName')} />
      </div>
      <TextField label={t('email')} type="email" autoComplete="email" {...fieldProps('email')} />
      <TextField
        label={t('phone')}
        hint={t('phoneHint')}
        type="tel"
        autoComplete="tel"
        {...fieldProps('phone')}
      />
      <TextField
        label={t('password')}
        hint={t('passwordHint')}
        type="password"
        autoComplete="new-password"
        {...fieldProps('password')}
      />
      <details open={errors.birthDate ? true : undefined}>
        <summary className="min-h-11 cursor-pointer leading-[44px] font-semibold">
          {t('optional')}
        </summary>
        <div className="grid gap-4 pt-1 sm:grid-cols-2">
          <label className="mm-input">
            {t('gender')}
            <select {...register('gender')}>
              <option value="">{t('genderNone')}</option>
              <option value="female">{t('genderFemale')}</option>
              <option value="male">{t('genderMale')}</option>
              <option value="other">{t('genderOther')}</option>
            </select>
          </label>
          <TextField
            label={t('birthDate')}
            type="date"
            autoComplete="bday"
            {...fieldProps('birthDate')}
          />
        </div>
      </details>
      <TermsField error={errorText(errors.acceptedTerms)} inputProps={register('acceptedTerms')} />
      <FormError message={errorText(errors.root)} />
      <button type="submit" disabled={isSubmitting} className="mm-btn w-full">
        {isSubmitting ? t('pending') : t('submit')}
      </button>
      <p className="text-center">
        {t.rich('switch', {
          link: (chunks) => (
            <Link href={withNext('/login', next)} className="text-link">
              {chunks}
            </Link>
          ),
        })}
      </p>
    </form>
  )
}
