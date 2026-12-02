import { useId, type ChangeEvent } from 'react'
import type { Question } from '../format/types'
import styles from './BriefingForm.module.css'

interface FieldProps {
  question: Question
  value: unknown
  onChange: (value: unknown) => void
  error?: string
}

export function FieldRenderer({ question: q, value, onChange, error }: FieldProps) {
  const id = useId()
  const baseInputProps = {
    id,
    className: `${styles.input}${error ? ` ${styles.inputError}` : ''}`,
    'aria-describedby': (q.help ? `${id}-help` : '') + (error ? ` ${id}-error` : ''),
    'aria-required': q.required || undefined,
    'aria-invalid': error ? ('true' as const) : undefined,
  }

  const field = (() => {
    switch (q.type) {
      case 'texto':
      case 'email':
      case 'telefone':
      case 'link':
      case 'numero':
      case 'data':
        return (
          <input
            {...baseInputProps}
            type={typeAttr(q.type)}
            placeholder={q.placeholder}
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
          />
        )

      case 'paragrafo':
        return (
          <textarea
            {...baseInputProps}
            className={`${styles.input} ${styles.textarea}${error ? ` ${styles.inputError}` : ''}`}
            placeholder={q.placeholder}
            value={(value as string) ?? ''}
            rows={4}
            onChange={(e: ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value)}
          />
        )

      case 'escolha':
        return (
          <div className={styles.pills} role="radiogroup" aria-labelledby={`${id}-label`}>
            {q.options?.map((opt) => (
              <label
                key={opt.value}
                className={`${styles.pill}${value === opt.value ? ` ${styles.pillActive}` : ''}`}
              >
                <input
                  type="radio"
                  name={id}
                  value={opt.value}
                  checked={value === opt.value}
                  onChange={() => onChange(opt.value)}
                  className={styles.srOnly}
                />
                {opt.label}
              </label>
            ))}
          </div>
        )

      case 'multipla': {
        const selected = (value as string[]) ?? []
        return (
          <div className={styles.pills} role="group" aria-labelledby={`${id}-label`}>
            {q.options?.map((opt) => {
              const checked = selected.includes(opt.value)
              return (
                <label
                  key={opt.value}
                  className={`${styles.pill}${checked ? ` ${styles.pillActive}` : ''}`}
                >
                  <input
                    type="checkbox"
                    value={opt.value}
                    checked={checked}
                    onChange={() => {
                      if (checked) {
                        onChange(selected.filter((v) => v !== opt.value))
                      } else {
                        onChange([...selected, opt.value])
                      }
                    }}
                    className={styles.srOnly}
                  />
                  {opt.label}
                </label>
              )
            })}
          </div>
        )
      }

      case 'lista':
        return (
          <select
            {...baseInputProps}
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
          >
            <option value="">{q.placeholder ?? 'Selecione…'}</option>
            {q.options?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )

      case 'escala': {
        const min = q.scaleMin ?? 0
        const max = q.scaleMax ?? 10
        const nums = Array.from({ length: max - min + 1 }, (_, i) => min + i)
        return (
          <div className={styles.scale} role="radiogroup" aria-labelledby={`${id}-label`}>
            {nums.map((n) => (
              <label
                key={n}
                className={`${styles.scaleBtn}${value === n ? ` ${styles.pillActive}` : ''}`}
              >
                <input
                  type="radio"
                  name={id}
                  value={n}
                  checked={value === n}
                  onChange={() => onChange(n)}
                  className={styles.srOnly}
                />
                {n}
              </label>
            ))}
          </div>
        )
      }

      case 'arquivo':
        return (
          <label className={styles.fileLabel}>
            <input
              {...baseInputProps}
              type="file"
              multiple={q.multiple}
              accept="image/*,application/pdf,video/mp4,video/quicktime"
              className={styles.srOnly}
              onChange={(e) => {
                const files = Array.from(e.target.files ?? [])
                onChange(files)
              }}
            />
            <span className={styles.fileBtn}>
              {q.placeholder ?? (q.multiple ? 'Escolher arquivos' : 'Escolher arquivo')}
            </span>
            {Array.isArray(value) && value.length > 0 && (
              <ul className={styles.fileList}>
                {(value as File[]).map((f, i) => (
                  <li key={i} className={styles.fileItem}>
                    <span className={styles.fileName}>{f.name}</span>
                    <span className={styles.fileSize}>{(f.size / 1024).toFixed(0)} KB</span>
                  </li>
                ))}
              </ul>
            )}
          </label>
        )

      default:
        return null
    }
  })()

  return (
    <div className={styles.field}>
      <label id={`${id}-label`} htmlFor={q.type !== 'escolha' && q.type !== 'multipla' && q.type !== 'escala' ? id : undefined} className={styles.fieldLabel}>
        {q.title}
        {q.required && <span className={styles.required} aria-hidden="true"> *</span>}
      </label>
      {q.help && (
        <p id={`${id}-help`} className={styles.fieldHelp}>{q.help}</p>
      )}
      {field}
      {error && (
        <p id={`${id}-error`} className={styles.fieldError} role="alert">{error}</p>
      )}
    </div>
  )
}

function typeAttr(type: string): string {
  switch (type) {
    case 'email':    return 'email'
    case 'telefone': return 'tel'
    case 'link':     return 'url'
    case 'numero':   return 'number'
    case 'data':     return 'date'
    default:         return 'text'
  }
}
