import { useTranslations } from 'next-intl'

type FormErrorLike = { message?: string } | undefined

/** Form errors carry a key from `errors` in messages/*.json. This turns it into text. */
export function useErrorText() {
  const t = useTranslations('errors')

  return (error: FormErrorLike) => {
    if (!error) return undefined
    const key = error.message as Parameters<typeof t>[0]
    return t.has(key) ? t(key) : t('invalid')
  }
}
