import { useTranslations } from 'next-intl'
import { useId, type ComponentProps, type ReactNode } from 'react'
import { Link } from '@/i18n/navigation'

type TermsFieldProps = { error?: string; inputProps: ComponentProps<'input'> }

// Opens in a new tab, so a half-filled form is not lost.
const linkTo = (href: string) =>
  function LegalLink(chunks: ReactNode) {
    return (
      <Link href={href} target="_blank" className="text-link">
        {chunks}
      </Link>
    )
  }

export function TermsField({ error, inputProps }: TermsFieldProps) {
  const t = useTranslations('signUp')
  const errorId = useId()

  return (
    <div className={`mm-input ${error ? 'mm-input--error' : ''}`}>
      <label className="mm-check">
        <input
          {...inputProps}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        <span>
          {t.rich('terms', {
            terms: linkTo('/terms'),
            privacy: linkTo('/privacy'),
            cookies: linkTo('/cookies'),
          })}
        </span>
      </label>
      {error && <small id={errorId}>{error}</small>}
    </div>
  )
}
