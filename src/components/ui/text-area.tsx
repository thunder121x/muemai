import { useId, type ComponentProps } from 'react'

type TextAreaProps = ComponentProps<'textarea'> & { label: string; hint?: string; error?: string }

/** `TextField` for longer text. */
export function TextArea({ label, hint, error, ...textareaProps }: TextAreaProps) {
  const id = useId()
  const note = error ?? hint
  const noteId = `${id}-note`

  return (
    <div className={`mm-input ${error ? 'mm-input--error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <textarea
        {...textareaProps}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
        className={error ? 'border-2 border-danger' : undefined}
      />
      {note && (
        <small id={noteId} className={error ? undefined : 'text-ink-muted'}>
          {note}
        </small>
      )}
    </div>
  )
}
