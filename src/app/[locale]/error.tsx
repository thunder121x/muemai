'use client'

import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useEffect } from 'react'

type ErrorPageProps = { error: Error & { digest?: string }; retry: () => void }

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  const t = useTranslations('crash')

  useEffect(() => console.error(error), [error])

  return (
    <main
      id="main"
      className="mm-scene flex min-h-page flex-col items-center justify-center p-4 text-center"
    >
      <Image src="/brand/art/hand-plasters.png" alt="" width={280} height={280} />
      <h1 className="title-l mt-4">{t('title')}</h1>
      <p className="body-l mt-1 mb-8">{t('body')}</p>
      <button type="button" onClick={() => retry()} className="mm-btn">
        {t('retry')}
      </button>
    </main>
  )
}
