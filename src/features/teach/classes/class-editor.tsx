'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { useWatch } from 'react-hook-form'
import { TextArea } from '@/components/ui/text-area'
import { TextField } from '@/components/ui/text-field'
import { FormError } from '@/features/auth/form-error'
import { useErrorText } from '@/features/auth/use-error-text'
import type { ClassForm } from './class-form'
import { ClassPreview } from './class-preview'
import { CraftField } from './craft-field'
import { PhotoField } from './photo-field'
import { useClassForm } from './use-class-form'

type ClassEditorProps = {
  /** Missing for a new class. */
  id?: string
  form: ClassForm
  isOpen?: boolean
  /** The house and where it is, for the preview. */
  place: string
  canUpload: boolean
}

const TITLE_MAX = 80
const ALT_MAX = 200
const TEXT_MAX = 2000

export function ClassEditor({
  id,
  form: initial,
  isOpen = false,
  place,
  canUpload,
}: ClassEditorProps) {
  const t = useTranslations('classes')
  const errorText = useErrorText()
  const { form, formRef, saving, submit, saveDraft } = useClassForm(initial, id)
  const [isUploading, setIsUploading] = useState(false)
  const { register, setValue, clearErrors, control, formState } = form
  const { errors } = formState
  const values = { ...initial, ...useWatch({ control }) }
  const hasFieldErrors = Object.keys(errors).some((name) => name !== 'root')
  const isBusy = saving !== null || isUploading

  const field = (name: keyof ClassForm, maxLength?: number) => ({
    error: errorText(errors[name]),
    maxLength,
    ...register(name),
  })
  const pick = <Name extends 'photo' | 'craft'>(name: Name, value: ClassForm[Name]) => {
    setValue(name, value as never, { shouldDirty: true })
    clearErrors(name)
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <form ref={formRef} method="post" noValidate onSubmit={submit}>
        <div className="mm-glass mm-glass--panel flex flex-col gap-[18px] p-[clamp(16px,3vw,32px)]">
          <PhotoField
            path={values.photo}
            error={errorText(errors.photo)}
            canUpload={canUpload}
            onAdd={(path) => pick('photo', path)}
            onBusy={setIsUploading}
          />
          <TextField
            label={t('photoAlt')}
            hint={t('photoAltHint')}
            {...field('photoAlt', ALT_MAX)}
          />
          <TextField label={t('name')} {...field('title', TITLE_MAX)} />
          <CraftField
            craft={values.craft}
            isFixed={isOpen}
            error={errorText(errors.craft)}
            onPick={(craft) => pick('craft', craft)}
          />
          <div className="grid grid-cols-2 gap-3">
            <TextField label={t('price')} inputMode="numeric" {...field('priceBaht', 5)} />
            <TextField label={t('groupSize')} inputMode="numeric" {...field('groupSize', 2)} />
          </div>
          <TextField label={t('hours')} inputMode="decimal" {...field('hours', 4)} />
          <TextArea
            label={t('description')}
            placeholder={t('descriptionPlaceholder')}
            {...field('description', TEXT_MAX)}
          />
          <TextArea
            label={t('included')}
            placeholder={t('includedPlaceholder')}
            hint={t('includedHint')}
            {...field('included', TEXT_MAX)}
          />
          <div className="flex flex-col gap-2.5 rounded-(--radius-l) bg-surface-raised px-[18px] py-3">
            <Toggle label={t('beginner')} hint={t('beginnerHint')}>
              <input type="checkbox" role="switch" {...register('isBeginnerFriendly')} />
            </Toggle>
            <Toggle label={t('solo')} hint={t('soloHint')}>
              <input type="checkbox" role="switch" {...register('isSoloFriendly')} />
            </Toggle>
          </div>
          <details className="rounded-(--radius-l) bg-surface-raised px-[18px] py-3">
            <summary className="min-h-11 cursor-pointer content-center font-semibold">
              {t('english')}
            </summary>
            <div className="flex flex-col gap-4 pt-2 pb-3">
              <p className="text-base text-ink-muted">{t('englishHint')}</p>
              <TextField label={t('nameEn')} lang="en" {...field('titleEn', TITLE_MAX)} />
              <TextField label={t('photoAltEn')} lang="en" {...field('photoAltEn', ALT_MAX)} />
              <TextArea
                label={t('descriptionEn')}
                lang="en"
                {...field('descriptionEn', TEXT_MAX)}
              />
              <TextArea label={t('includedEn')} lang="en" {...field('includedEn', TEXT_MAX)} />
            </div>
          </details>
          <FormError message={errorText(errors.root)} />
          {hasFieldErrors && (
            <p role="alert" className="mm-note mm-note--danger">
              {t('incomplete')}
            </p>
          )}
        </div>
        <div className="mm-glass fixed inset-x-4 bottom-[18px] z-10 flex gap-2 rounded-[38px] p-2 md:static md:mt-5 md:inline-flex">
          <button
            type="button"
            onClick={saveDraft}
            disabled={isBusy}
            className="mm-btn mm-btn--soft flex-1 whitespace-nowrap max-md:px-3"
          >
            {saving === 'draft' ? t('saving') : t('saveDraft')}
          </button>
          <button
            type="submit"
            disabled={isBusy}
            className="mm-btn flex-1 whitespace-nowrap max-md:px-3"
          >
            {saving === 'submit' ? t('sending') : t('submit')}
          </button>
        </div>
      </form>
      <ClassPreview form={values} place={place} />
    </div>
  )
}

type ToggleProps = { label: string; hint: string; children: React.ReactNode }

function Toggle({ label, hint, children }: ToggleProps) {
  return (
    <label className="mm-toggle">
      <span>
        {label}
        <small>{hint}</small>
      </span>
      {children}
    </label>
  )
}
