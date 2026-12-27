import type { Metadata } from 'next'
import { getLocale, getTranslations } from 'next-intl/server'
import { MessageScreen } from '@/components/layout/message-screen'
import { getSession } from '@/features/auth/session'
import { AcceptScreen } from '@/features/tickets/accept-screen'
import { transferTokenSchema } from '@/features/tickets/schemas'
import { getTransfer } from '@/features/tickets/transfer'
import { Link } from '@/i18n/navigation'

type AcceptPageProps = { params: Promise<{ token: string }> }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('accept')
  // The address is a secret: no search engine, and no other site is told about it.
  return { title: t('pageTitle'), robots: { index: false }, referrer: 'no-referrer' }
}

export default async function AcceptPage({ params }: AcceptPageProps) {
  const [locale, session, t] = await Promise.all([
    getLocale(),
    getSession(),
    getTranslations('accept'),
  ])
  const token = transferTokenSchema.safeParse((await params).token)
  const transfer = token.success ? await getTransfer(token.data, locale) : null
  // Only looking changes nothing, because chat apps open links by themselves for a preview.
  if (token.success && transfer) {
    return <AcceptScreen transfer={transfer} token={token.data} userId={session?.user.id} />
  }

  return (
    <MessageScreen
      art="/brand/art/hand-clean.png"
      title={t('invalidTitle')}
      body={t('invalidBody')}
      action={
        <Link href="/" className="mm-btn">
          {t('home')}
        </Link>
      }
    />
  )
}
