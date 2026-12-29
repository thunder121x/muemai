import type { Metadata } from 'next'
import Image from 'next/image'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { getSession } from '@/features/auth/session'
import { bookingIdSchema } from '@/features/booking/schemas'
import { ReviewForm } from '@/features/reviews/review-form'
import { getReviewable } from '@/features/reviews/write-review'
import { PanelScreen } from '@/features/tickets/panel-screen'
import { CRAFT_ART } from '@/features/workshops/crafts'
import { redirect } from '@/i18n/navigation'
import { withNext } from '@/lib/safe-redirect'
import { isStorageReady } from '@/lib/storage'

type ReviewPageProps = { params: Promise<{ id: string }> }

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('review')
  return { title: t('write'), robots: { index: false } }
}

export default async function ReviewPage({ params }: ReviewPageProps) {
  const id = bookingIdSchema.safeParse((await params).id)
  if (!id.success) notFound()

  const [locale, session, t] = await Promise.all([
    getLocale(),
    getSession(),
    getTranslations('review'),
  ])
  if (!session) {
    return redirect({ href: withNext('/login', `/tickets/${id.data}/review`), locale })
  }

  const found = await getReviewable({ bookingId: id.data, userId: session.user.id }, locale)
  // Already reviewed, not checked in, or someone else's. The list shows which classes can be.
  if (!found) return redirect({ href: '/tickets', locale })

  return (
    <PanelScreen title={t('title', { title: found.title })}>
      <Image
        src={CRAFT_ART[found.craft]}
        alt=""
        width={220}
        height={220}
        className="relative z-1 mx-auto -mt-4 -mb-11"
      />
      <div className="[&>form]:pt-14">
        <ReviewForm
          bookingId={found.bookingId}
          houseSlug={found.houseSlug}
          canUpload={isStorageReady}
        />
      </div>
    </PanelScreen>
  )
}
