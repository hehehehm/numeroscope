import { useEffect, useState, type ReactNode } from 'react'
import { formatDate, parseDate } from './lib/numerology'

export function todayISO(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function isMaster(n: number) {
  return n === 11 || n === 22 || n === 33
}

export function toISO(text: string): string {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text)
  if (!m) return ''
  const iso = `${m[3]}-${m[2]}-${m[1]}`
  return parseDate(iso) ? iso : ''
}

export function maskDate(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 8)
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter((x) => x.length > 0).join('.')
}

export function dateMessage(text: string, mode: 'birth' | 'any', required: boolean, complete: boolean): string | null {
  if (!text) return required && complete ? 'Укажите дату' : null
  if (text.length < 10) return complete ? 'Введите дату в формате дд.мм.гггг' : null
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text)
  if (!m) return 'Введите дату в формате дд.мм.гггг'
  const year = Number(m[3])
  if (year < 1900 || year > 2100) return 'Год должен быть от 1900 до 2100'
  const iso = toISO(text)
  if (!iso) return 'Такой даты нет'
  if (mode === 'birth' && iso > todayISO()) return 'Дата рождения не может быть в будущем'
  return null
}

export function DateField({
  label,
  value,
  onChange,
  mode = 'any',
  required = false,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  mode?: 'birth' | 'any'
  required?: boolean
}) {
  const initial = parseDate(value)
  const [text, setText] = useState(initial ? formatDate(initial) : '')
  const [touched, setTouched] = useState(false)
  useEffect(() => {
    const d = parseDate(value)
    if (d && toISO(text) !== value) setText(formatDate(d))
    if (!value && text && !d) setText('')
  }, [value])
  const onText = (raw: string) => {
    const masked = maskDate(raw)
    setText(masked)
    const iso = toISO(masked)
    if (iso && mode === 'birth' && iso > todayISO()) {
      onChange('')
      return
    }
    onChange(iso)
  }
  const error = dateMessage(text, mode, required, touched)
  return (
    <div className={error ? 'field invalid' : 'field'}>
      <label>{label}</label>
      <div className="date-wrap">
        <input
          className="date-text"
          type="text"
          inputMode="numeric"
          placeholder="дд.мм.гггг"
          value={text}
          onChange={(e) => onText(e.target.value)}
          onBlur={() => setTouched(true)}
          aria-invalid={Boolean(error)}
        />
        <label className="date-pick" aria-label="Выбрать дату">
          <svg viewBox="0 0 24 24">
            <rect x="3" y="5" width="18" height="16" />
            <path d="M3 10h18M8 3v4M16 3v4" />
          </svg>
          <input
            type="date"
            tabIndex={-1}
            value={parseDate(value) ? value : ''}
            min="1900-01-01"
            max={mode === 'birth' ? todayISO() : '2100-12-31'}
            onChange={(e) => {
              const next = e.target.value
              const d = parseDate(next)
              setText(d ? formatDate(d) : '')
              setTouched(true)
              if (mode === 'birth' && next && next > todayISO()) {
                onChange('')
                return
              }
              onChange(next)
            }}
          />
        </label>
      </div>
      {error && <p className="field-msg">{error}</p>}
    </div>
  )
}

export function NameField({
  label,
  value,
  onChange,
  placeholder = 'Например: Анна Смирнова',
  error,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  error?: string | null
}) {
  return (
    <div className={error ? 'field invalid' : 'field'}>
      <label>{label}</label>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        aria-invalid={Boolean(error)}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <p className="field-msg">{error}</p>}
    </div>
  )
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty-state">
      <div className="cap">{title}</div>
      <p>{text}</p>
    </div>
  )
}

export function Deck({ children }: { children: ReactNode }) {
  return <div className="deck">{children}</div>
}

export function Master({ n }: { n: number }) {
  return isMaster(n) ? <span className="master">мастер</span> : null
}
