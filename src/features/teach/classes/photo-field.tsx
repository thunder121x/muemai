'use client'

import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useId, useState, type ChangeEvent } from 'react'
import { uploadPhoto, type UploadResult } from '@/features/photos/actions'
import { shrinkPhoto } from '@/features/photos/shrink-photo'

type PhotoFieldProps = {
  path: string
  error?: string
  canUpload: boolean
  onAdd: (path: string) => void
  onBusy: (isBusy: boolean) => void
}

type Problem = Exclude<UploadResult['status'], 'added'>

async function send(file: File): Promise<UploadResult> {
  const photo = await shrinkPhoto(file)
  if (!photo) return { status: 'unreadable' }
  const form = new FormData()
  form.set('photo', photo, 'photo.jpg')
  return uploadPhoto(form)
}

export function PhotoField({ path, error, canUpload, onAdd, onBusy }: PhotoFieldProps) {
  const t = useTranslations('classes')
  const noteId = useId()
  const [isBusy, setIsBusy] = useState(false)
  const [problem, setProblem] = useState<Problem | null>(null)

  const setBusy = (value: boolean) => {
    setIsBusy(value)
    onBusy(value)
  }

  async function add({ target }: ChangeEvent<HTMLInputElement>) {
    const file = target.files?.[0]
    if (!file || isBusy) return
    setProblem(null)
    setBusy(true)
    const result = await send(file).catch((cause: unknown): UploadResult => {
      console.error('Could not send the photo', cause)
      return { status: 'failed' }
    })
    setBusy(false)
    // Choosing the same file again should also count as a change.
    target.value = ''
    if (result.status === 'added') return onAdd(result.path)
    setProblem(result.status)
  }

  if (!canUpload) return <p className="mm-note mm-note--warning">{t('noStorage')}</p>

  const note = problem ? t(`photo_${problem}`) : error
  return (
    <div className="flex flex-col gap-2">
      <label className="relative flex aspect-video w-full cursor-pointer items-center justify-center overflow-hidden rounded-(--radius-l) bg-primary-soft text-center font-semibold text-on-primary-soft focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus">
        {path && (
          <Image
            src={path}
            alt=""
            fill
            sizes="(min-width: 768px) 700px, 100vw"
            className="object-cover"
          />
        )}
        <span className={path ? 'absolute right-3 bottom-3 mm-tag' : 'px-4'}>
          {isBusy ? t('photoSending') : path ? t('photoChange') : t('photo')}
        </span>
        <input
          type="file"
          name="photo"
          accept="image/jpeg,image/png,image/webp"
          onChange={add}
          // Not disabled while sending, because that would lose the keyboard's place.
          aria-disabled={isBusy}
          aria-invalid={note ? true : undefined}
          aria-describedby={note ? noteId : undefined}
          className="sr-only"
        />
      </label>
      {/* Outside the label, which would otherwise lose its name. */}
      <p role="status" className="sr-only">
        {isBusy && t('photoSending')}
      </p>
      {note && (
        <p id={noteId} role="alert" className="mm-note mm-note--danger">
          {note}
        </p>
      )}
    </div>
  )
}
