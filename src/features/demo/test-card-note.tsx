import { useTranslations } from 'next-intl'

/** Shown before Stripe's page opens. Stripe is in test mode, where real cards don't work. */
export function TestCardNote() {
  const t = useTranslations('demo')

  return (
    <p className="mm-note">
      {/* One child, because mm-note puts each child in its own column. */}
      <span>
        {t.rich('testCard', {
          card: (chunks) => <strong className="whitespace-nowrap">{chunks}</strong>,
        })}
      </span>
    </p>
  )
}
