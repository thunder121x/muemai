'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { TextField } from '@/components/ui/text-field'
import { authClient } from '@/features/auth/auth-client'
import { callAuth, getFormErrorKey } from '@/features/auth/call-auth'
import { FormError } from '@/features/auth/form-error'
import { passwordChangeSchema, type PasswordChange } from '@/features/auth/schemas'
import { useErrorText } from '@/features/auth/use-error-text'
import { useRouter } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'

const SIGNED_OUT = 401

type View = 'closed' | 'open' | 'cancelled' | 'saved'

/** One row until it is needed. */
export function PasswordSection() {
  const t = useTranslations('account')
  const [view, setView] = useState<View>('closed')

  return (
    <div>
      {view === 'open' ? (
        <PasswordForm close={() => setView('cancelled')} finish={() => setView('saved')} />
      ) : (
        <div className="mm-row">
          <span className="mm-row__main">
            {t('password')}
            <small>{t('passwordHint')}</small>
          </span>
          <button
            type="button"
            // The keyboard comes back here when the form closes.
            autoFocus={view !== 'closed'}
            onClick={() => setView('open')}
            aria-label={t('changePassword')}
            className="mm-btn mm-btn--soft mm-btn--s"
          >
            {t('change')}
          </button>
        </div>
      )}
      {/* Always on the page, so screen readers notice when the text arrives. */}
      <p role="status" className="px-4 font-semibold not-empty:mt-3">
        {view === 'saved' && t('passwordSaved')}
      </p>
    </div>
  )
}

function PasswordForm({ close, finish }: { close: () => void; finish: () => void }) {
  const t = useTranslations('account')
  const tFields = useTranslations('signUp')
  const errorText = useErrorText()
  const router = useRouter()
  const { register, handleSubmit, setError, formState } = useForm<PasswordChange>({
    resolver: zodResolver(passwordChangeSchema),
  })
  const { errors, isSubmitting } = formState

  async function change(values: PasswordChange) {
    const error = await callAuth(() =>
      authClient.changePassword({ ...values, revokeOtherSessions: true }),
    )
    if (!error) return finish()
    if (error.status === SIGNED_OUT) return router.push(withNext('/login', '/account/profile'))
    if (error.code === 'INVALID_PASSWORD') {
      return setError('currentPassword', { message: 'passwordWrong' }, { shouldFocus: true })
    }
    setError('root', { message: getFormErrorKey(error, 'passwordFailed') })
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit(change)}
      className="flex flex-col gap-4 rounded-(--radius-l) bg-surface p-[clamp(18px,3vw,28px)]"
    >
      <h2 className="title-s">{t('changePassword')}</h2>
      <TextField
        label={t('currentPassword')}
        type="password"
        autoComplete="current-password"
        autoFocus
        error={errorText(errors.currentPassword)}
        {...register('currentPassword')}
      />
      <TextField
        label={t('newPassword')}
        hint={tFields('passwordHint')}
        type="password"
        autoComplete="new-password"
        error={errorText(errors.newPassword)}
        {...register('newPassword')}
      />
      <p className="text-base text-ink-muted">{t('passwordNote')}</p>
      <FormError message={errorText(errors.root)} />
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={isSubmitting} className="mm-btn">
          {isSubmitting ? t('saving') : t('changePassword')}
        </button>
        <button
          type="button"
          onClick={close}
          disabled={isSubmitting}
          className="mm-btn mm-btn--soft"
        >
          {t('cancel')}
        </button>
      </div>
    </form>
  )
}
