'use client'

import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useRef, useState, type ChangeEvent, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { Icon } from '@/components/ui/icon'
import { TextField } from '@/components/ui/text-field'
import { sendPhoto, type PhotoProblem } from '@/features/photos/send-photo'
import { MAX_PHOTO_ALT, MAX_PHOTOS } from './tags'

export type ReviewPhoto = { path: string; alt: string }

type ReviewPhotosProps = {
  bookingId: string
  photos: readonly ReviewPhoto[]
  /** Show which photos still need words. */
  showMissing: boolean
  onChange: (change: (photos: readonly ReviewPhoto[]) => readonly ReviewPhoto[]) => void
  onBusy: (isBusy: boolean) => void
}

export function ReviewPhotos(props: ReviewPhotosProps) {
  const { bookingId, photos, showMissing, onChange, onBusy } = props
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const isFull = photos.length >= MAX_PHOTOS

  // Drawn at once, so that the field to go to is there and switched on.
  function add(path: string) {
    const wasOnButton = document.activeElement === input.current
    flushSync(() => onChange((current) => [...current, { path, alt: '' }]))
    // Someone who went on writing their review is left alone.
    if (wasOnButton) [...(list.current?.querySelectorAll('input') ?? [])].at(-1)?.focus()
  }

  function remove(path: string) {
    flushSync(() => onChange((current) => current.filter((photo) => photo.path !== path)))
    input.current?.focus()
  }

  const describe = (path: string, alt: string) =>
    onChange((current) => current.map((photo) => (photo.path === path ? { path, alt } : photo)))

  return (
    <div className="flex flex-col gap-3">
      <div ref={list} className="flex flex-col gap-3 empty:hidden">
        {photos.map((photo, index) => (
          <PhotoRow
            key={photo.path}
            photo={photo}
            number={index + 1}
            isMissing={showMissing && !photo.alt.trim()}
            onDescribe={(alt) => describe(photo.path, alt)}
            onRemove={() => remove(photo.path)}
          />
        ))}
      </div>
      <AddPhoto bookingId={bookingId} input={input} isFull={isFull} onAdded={add} onBusy={onBusy} />
    </div>
  )
}

type PhotoRowProps = {
  photo: ReviewPhoto
  number: number
  isMissing: boolean
  onDescribe: (alt: string) => void
  onRemove: () => void
}

function PhotoRow({ photo, number, isMissing, onDescribe, onRemove }: PhotoRowProps) {
  const t = useTranslations('review')

  return (
    <div className="flex items-start gap-3">
      <Image
        src={photo.path}
        alt=""
        width={88}
        height={88}
        className="size-[88px] flex-none rounded-(--radius-m) object-cover"
      />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1 [&>.mm-input]:w-full">
        <TextField
          label={t('photoAlt', { number })}
          placeholder={t('photoAltHint')}
          maxLength={MAX_PHOTO_ALT}
          value={photo.alt}
          error={isMissing ? t('needAlt') : undefined}
          onChange={({ target }) => onDescribe(target.value)}
        />
        <button
          type="button"
          onClick={onRemove}
          className="text-link inline-flex min-h-11 items-center"
        >
          {t('photoRemove', { number })}
        </button>
      </div>
    </div>
  )
}

type AddPhotoProps = {
  bookingId: string
  input: RefObject<HTMLInputElement | null>
  isFull: boolean
  onAdded: (path: string) => void
  onBusy: (isBusy: boolean) => void
}

function AddPhoto({ bookingId, input, isFull, onAdded, onBusy }: AddPhotoProps) {
  const t = useTranslations('review')
  const tPhoto = useTranslations('classes')
  const [isBusy, setIsBusy] = useState(false)
  const [problem, setProblem] = useState<PhotoProblem | null>(null)

  async function add({ target }: ChangeEvent<HTMLInputElement>) {
    const file = target.files?.[0]
    if (!file || isBusy) return
    setProblem(null)
    setIsBusy(true)
    onBusy(true)
    const result = await sendPhoto(file, bookingId)
    setIsBusy(false)
    onBusy(false)
    // Choosing the same file again should also count as a change.
    target.value = ''
    if (result.status === 'added') return onAdded(result.path)
    setProblem(result.status)
  }

  return (
    <>
      <label
        className={`mm-btn mm-btn--soft cursor-pointer focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus ${isFull ? 'hidden' : ''}`}
      >
        <Icon name="camera" />
        {isBusy ? tPhoto('photoSending') : t('photoAdd')}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={add}
          disabled={isFull}
          aria-disabled={isBusy}
          className="sr-only"
        />
      </label>
      <p role="status" className="sr-only">
        {isBusy && tPhoto('photoSending')}
      </p>
      {problem && (
        <p role="alert" className="mm-note mm-note--danger">
          {tPhoto(`photo_${problem}`)}
        </p>
      )}
    </>
  )
}
