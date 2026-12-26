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
import { signInSchema, type SignInInput, type SignInValues } from './schemas'
import { useErrorText } from './use-error-text'

const UNAUTHORIZED = 401

export function SignInForm({ next }: { next: string }) {
  const t = useTranslations('signIn')
  const errorText = useErrorText()
  const router = useRouter()
  const { register, handleSubmit, setError, formState } = useForm<
    SignInInput,
    unknown,
    SignInValues
  >({ resolver: zodResolver(signInSchema) })
  const { errors, isSubmitting } = formState

  async function signIn(values: SignInValues) {
    const error = await callAuth(() => authClient.signIn.email(values))

    if (!error) {
      router.replace(next)
      router.refresh()
      return
    }
    if (error.status === UNAUTHORIZED) {
      setError('password', { message: 'wrongCredentials' }, { shouldFocus: true })
      return
    }
    setError('root', { message: getFormErrorKey(error, 'signInFailed') })
  }

  return (
    <form
      // Until JavaScript loads, a plain submit must not put the password in the address bar.
      method="post"
      noValidate
      onSubmit={handleSubmit(signIn)}
      className="flex flex-col gap-[18px]"
    >
      <h2 className="title-m">{t('title')}</h2>
      <TextField
        label={t('email')}
        type="email"
        autoComplete="email"
        error={errorText(errors.email)}
        {...register('email')}
      />
      <TextField
        label={t('password')}
        type="password"
        autoComplete="current-password"
        error={errorText(errors.password)}
        {...register('password')}
      />
      <Link href="/forgot-password" className="self-start py-1.5 font-semibold">
        {t('forgot')}
      </Link>
      <FormError message={errorText(errors.root)} />
      <button type="submit" disabled={isSubmitting} className="mm-btn w-full">
        {isSubmitting ? t('pending') : t('submit')}
      </button>
      <p className="text-center">
        {t.rich('switch', {
          link: (chunks) => (
            <Link href={withNext('/signup', next)} className="text-link">
              {chunks}
            </Link>
          ),
        })}
      </p>
    </form>
  )
}
