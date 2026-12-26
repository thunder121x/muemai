import { getTranslations } from 'next-intl/server'
import { MessageScreen } from '@/components/layout/message-screen'
import { Link } from '@/i18n/navigation'

export default async function NotFound() {
  const t = await getTranslations('notFound')

  return (
    <MessageScreen
      art="/brand/art/magnifier.png"
      title={t('title')}
      body={t('body')}
      action={
        <Link href="/" className="mm-btn">
          {t('home')}
        </Link>
      }
    />
  )
}
