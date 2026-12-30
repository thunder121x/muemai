import { useTranslations } from 'next-intl'

/** On every page, so nobody takes the samples for a real shop. Its height is in globals.css. */
export function DemoBar() {
  const t = useTranslations('demo')

  return (
    <aside
      aria-label={t('label')}
      className="flex min-h-(--demo-bar) items-center justify-center bg-(--guava-900) px-4 py-1.5 text-center text-[15px] leading-snug font-medium text-(--pink-100)"
    >
      {t('bar')}
    </aside>
  )
}
