import { useId, type ComponentProps } from 'react'

type TextFieldProps = ComponentProps<'input'> & {
  label: string
  hint?: string
  error?: string
}

export function TextField({ label, hint, error, ...inputProps }: TextFieldProps) {
  const id = useId()
  const note = error ?? hint
  const noteId = `${id}-note`

  return (
    <div className={`mm-input ${error ? 'mm-input--error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <input
        {...inputProps}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
      />
      {note && (
        <small id={noteId} className={error ? undefined : 'text-ink-muted'}>
          {note}
        </small>
      )}
    </div>
  )
}
