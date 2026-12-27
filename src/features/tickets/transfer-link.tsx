'use client'

import { useTranslations } from 'next-intl'
import { useRef, useState, useTransition } from 'react'
import { TextField } from '@/components/ui/text-field'
import { FormError } from '@/features/auth/form-error'
import { createTransferLink, revokeTransferLink } from './transfer-actions'

type TransferLinkProps = { bookingId: string; title: string; hasLink: boolean }
type Notice = 'created' | 'copied' | 'withdrawn' | 'gone'
type Problem = 'failed' | 'copyFailed'

function connectionLost(error: unknown) {
  console.error('Could not reach the server', error)
  return { status: 'failed' as const }
}

/** The link is only shown right after it is made, because the server keeps no copy. */
export function TransferLink({ bookingId, title, hasLink }: TransferLinkProps) {
  const t = useTranslations('send')
  const [url, setUrl] = useState<string>()
  const [isLinkOpen, setIsLinkOpen] = useState(hasLink)
  const [notice, setNotice] = useState<Notice>()
  const [problem, setProblem] = useState<Problem>()
  const [isPending, startTransition] = useTransition()
  const status = useRef<HTMLParagraphElement>(null)

  function show(next: { notice?: Notice; problem?: Problem }) {
    setNotice(next.notice)
    setProblem(next.problem)
  }

  /** For results that remove the button that was pressed, which would lose the focus. */
  function showResult(result: Notice, nextUrl?: string) {
    setUrl(nextUrl)
    setIsLinkOpen(nextUrl !== undefined)
    show({ notice: result })
    status.current?.focus()
  }

  const create = () =>
    startTransition(async () => {
      const result = await createTransferLink(bookingId).catch(connectionLost)
      if (result.status === 'failed') return show({ problem: 'failed' })
      showResult(result.status, result.status === 'created' ? result.url : undefined)
    })

  const withdraw = () =>
    startTransition(async () => {
      const result = await revokeTransferLink(bookingId).catch(connectionLost)
      if (result.status === 'failed') return show({ problem: 'failed' })
      showResult(result.status)
    })

  const copy = (link: string) =>
    navigator.clipboard.writeText(link).then(
      () => show({ notice: 'copied' }),
      () => show({ problem: 'copyFailed' }),
    )

  return (
    <div className="flex flex-col gap-3">
      {url && (
        <>
          <TextField
            label={t('link')}
            value={url}
            readOnly
            onFocus={(event) => event.target.select()}
          />
          <button type="button" onClick={() => copy(url)} className="mm-btn">
            {t('copy')}
          </button>
          <ShareButton title={title} url={url} />
        </>
      )}
      {!url && notice !== 'gone' && (
        <>
          {isLinkOpen && <p className="mm-note">{t('alreadyOpen')}</p>}
          <button type="button" onClick={create} disabled={isPending} className="mm-btn">
            {isLinkOpen ? t('createNew') : t('create')}
          </button>
        </>
      )}
      {isLinkOpen && (
        <button
          type="button"
          onClick={withdraw}
          disabled={isPending}
          className="mm-btn mm-btn--soft"
        >
          {t('withdraw')}
        </button>
      )}
      <p ref={status} role="status" tabIndex={-1} className="text-center text-base outline-none">
        {notice && t(notice)}
      </p>
      <FormError message={problem && t(problem)} />
    </div>
  )
}

/** The phone's own share menu, with LINE and other chats. Not every browser has one. */
function ShareButton({ title, url }: { title: string; url: string }) {
  const t = useTranslations('send')
  if (!('share' in navigator)) return null

  // Closing the menu without choosing also ends up here, and needs no message.
  const share = () =>
    navigator.share({ title, text: t('shareText', { title }), url }).catch(() => {})

  return (
    <button type="button" onClick={share} className="mm-btn mm-btn--soft">
      {t('share')}
    </button>
  )
}
