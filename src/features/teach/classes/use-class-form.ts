'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState, type FormEvent } from 'react'
import { useForm, type Resolver } from 'react-hook-form'
import { useRouter } from '@/i18n/navigation'
import { submitClass, type SaveResult } from './actions'
import { classFormSchema, readyClassSchema, type ClassForm } from './class-form'

const FIELD_ORDER: readonly (keyof ClassForm)[] = [
  'photo',
  'photoAlt',
  'title',
  'craft',
  'priceBaht',
  'groupSize',
  'hours',
  'description',
  'included',
  'titleEn',
  'photoAltEn',
  'descriptionEn',
  'includedEn',
]

/** `raw`: the server gets what was typed, and checks it again. */
const resolver = zodResolver(readyClassSchema, undefined, {
  raw: true,
}) as unknown as Resolver<ClassForm>

export function useClassForm(defaultValues: ClassForm, id?: string) {
  const router = useRouter()
  const formRef = useRef<HTMLFormElement>(null)
  const [saving, setSaving] = useState<'draft' | 'submit' | null>(null)
  const form = useForm<ClassForm>({ resolver, defaultValues, shouldFocusError: false })

  function showFirst(wrong: readonly string[]) {
    const name = FIELD_ORDER.find((field) => wrong.includes(field))
    const field = formRef.current?.querySelector<HTMLElement>(`[name="${name}"]`)
    // The English part may be folded away.
    field?.closest('details')?.setAttribute('open', '')
    field?.focus()
  }

  async function send(values: ClassForm, isSubmitted: boolean) {
    setSaving(isSubmitted ? 'submit' : 'draft')
    const result = await submitClass({ id, form: values, isSubmitted }).catch(
      (error: unknown): SaveResult => {
        console.error('Could not reach the server', error)
        return 'failed'
      },
    )
    if (result === 'saved') return router.push('/teach/classes')
    setSaving(null)
    // Going to the login page would lose everything they typed.
    form.setError('root', { message: result === 'signedOut' ? 'classSignedOut' : 'classFailed' })
  }

  async function saveDraft() {
    form.clearErrors()
    const draft = classFormSchema.safeParse(form.getValues())
    if (draft.success) return send(draft.data, false)
    for (const { path, message } of draft.error.issues) {
      form.setError(path[0] as keyof ClassForm, { message })
    }
    showFirst(draft.error.issues.map(({ path }) => String(path[0])))
  }

  const submit = (event: FormEvent) =>
    form.handleSubmit(
      (values) => send(values, true),
      (errors) => showFirst(Object.keys(errors)),
    )(event)
  return { form, formRef, saving, submit, saveDraft }
}
