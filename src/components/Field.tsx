import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react'

interface Base {
  label: string
  hint?: string
  error?: string
  optional?: boolean
}

type InputProps = Base & InputHTMLAttributes<HTMLInputElement> & { multiline?: false }
type AreaProps = Base & TextareaHTMLAttributes<HTMLTextAreaElement> & { multiline: true }

export function Field(props: InputProps | AreaProps) {
  const id = useId()
  const { label, hint, error, optional, multiline, ...rest } = props
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined
  const common = { id, 'aria-invalid': Boolean(error) || undefined, 'aria-describedby': describedBy, className: 'field__control' }

  return (
    <div className={`field${error ? ' field--error' : ''}`}>
      <label htmlFor={id} className="field__label">
        {label}
        {optional && <span className="field__optional">ըստ ցանկության</span>}
      </label>
      {multiline ? (
        <textarea {...common} {...(rest as TextareaHTMLAttributes<HTMLTextAreaElement>)} />
      ) : (
        <input {...common} {...(rest as InputHTMLAttributes<HTMLInputElement>)} />
      )}
      {error ? (
        <span id={`${id}-err`} className="field__error">
          {error}
        </span>
      ) : (
        hint && (
          <span id={`${id}-hint`} className="field__hint">
            {hint}
          </span>
        )
      )}
    </div>
  )
}
