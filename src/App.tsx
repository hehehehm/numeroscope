import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import {
  WEEKDAYS_RU,
  WEEKDAYS_MON,
  MONTHS_RU,
  MONTHS_FULL_RU,
  DAY_GOALS,
  addDays,
  ageOn,
  birthdayNumber,
  clampDay,
  compatibility,
  currentPeriodIndex,
  expressionNumber,
  forecast,
  formatDate,
  karmicDebts,
  lifeCycles,
  lifePathNumber,
  maturityNumber,
  mondayOffset,
  monthCalendar,
  nameNumbers,
  parseDate,
  psychoMatrix,
  startOfWeek,
  type CyclePeriod,
  type DayGoal,
  type KarmicDebt,
} from './lib/numerology'
import {
  BIRTHDAY,
  BRAND,
  CHALLENGE,
  COMPAT_LEVEL,
  DESTINY,
  KARMIC,
  KARMIC_SOURCE,
  LIFE_PATH,
  MATRIX_CELLS,
  MATRIX_LINES,
  MATURITY,
  PERSONAL_DAY,
  PERSONAL_MONTH,
  PERSONAL_YEAR,
  PERSONALITY,
  PINNACLE,
  SOUL,
  cellText,
  lineText,
  type FullMeaning,
} from './lib/meanings'
import {
  firstWord,
  loadActiveId,
  loadPartnerId,
  loadProfiles,
  markOnboarded,
  needsOnboarding,
  newProfile,
  saveActiveId,
  savePartnerId,
  saveProfiles,
  type Profile,
} from './lib/profiles'
import { sharePng, shareText } from './lib/share'
import { readTheme, renderPortraitPng } from './lib/exportPortrait'

type Tab = 'portrait' | 'birth' | 'name' | 'compat' | 'matrix' | 'forecast' | 'dates'
type Theme = 'dark' | 'light'

const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  {
    id: 'portrait',
    label: 'Портрет',
    icon: (
      <svg viewBox="0 0 24 24">
        <circle cx="12" cy="8" r="3.2" />
        <path d="M5.5 19c1.2-3.4 3.3-5 6.5-5s5.3 1.6 6.5 5" />
      </svg>
    ),
  },
  {
    id: 'birth',
    label: 'Путь',
    icon: (
      <svg viewBox="0 0 24 24">
        <rect x="3" y="5" width="18" height="16" />
        <path d="M3 10h18M8 3v4M16 3v4" />
      </svg>
    ),
  },
  {
    id: 'name',
    label: 'Имя',
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M5 19 12 5l7 14M8 14h8" />
      </svg>
    ),
  },
  {
    id: 'compat',
    label: 'Пара',
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M8 14a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7zM16 14a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" />
        <path d="M3.5 20c.8-2.6 2.5-4 4.5-4s3.7 1.4 4.5 4M11.5 20c.8-2.6 2.5-4 4.5-4s3.7 1.4 4.5 4" />
      </svg>
    ),
  },
  {
    id: 'matrix',
    label: 'Матрица',
    icon: (
      <svg viewBox="0 0 24 24">
        <rect x="3" y="3" width="18" height="18" />
        <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
      </svg>
    ),
  },
  {
    id: 'forecast',
    label: 'Прогноз',
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M4 6h16M4 12h16M4 18h10" />
      </svg>
    ),
  },
  {
    id: 'dates',
    label: 'Даты',
    icon: (
      <svg viewBox="0 0 24 24">
        <rect x="3" y="5" width="18" height="16" />
        <path d="M3 10h18M8 3v4M16 3v4M8 14h2M12 14h2M16 14h2M8 18h2M12 18h2" />
      </svg>
    ),
  },
]

const TITLES: Record<Tab, { title: string; sub: string }> = {
  portrait: { title: 'Мой портрет', sub: 'Сводка выбранного профиля, циклы и кармические долги' },
  birth: { title: 'Числа по дате рождения', sub: 'Жизненный путь, день, пинакли и вызовы' },
  name: { title: 'Числа по имени', sub: 'Судьба, душа и личность по буквам имени' },
  compat: { title: 'Совместимость', sub: 'Разбор по аспектам и сравнение матриц' },
  matrix: { title: 'Матрица Пифагора', sub: 'Психоматрица по методу Александрова' },
  forecast: { title: 'Прогноз', sub: 'Личный год, месяц, день, неделя и месяцы' },
  dates: { title: 'Даты', sub: 'Благоприятные дни месяца под выбранную цель' },
}

function todayISO(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function isMaster(n: number) {
  return n === 11 || n === 22 || n === 33
}

function loadTheme(): Theme {
  try {
    const v = localStorage.getItem('ns.theme')
    if (v === 'light' || v === 'dark') return v
  } catch {
  }
  return 'dark'
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', theme === 'light' ? '#E8EAEE' : '#07080C')
  try {
    localStorage.setItem('ns.theme', theme)
  } catch {
  }
  if (Capacitor.isNativePlatform()) {
    StatusBar.setStyle({ style: theme === 'light' ? Style.Light : Style.Dark }).catch(() => {})
    StatusBar.setBackgroundColor({ color: theme === 'light' ? '#E8EAEE' : '#07080C' }).catch(() => {})
  }
}

function toISO(text: string): string {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text)
  if (!m) return ''
  const iso = `${m[3]}-${m[2]}-${m[1]}`
  return parseDate(iso) ? iso : ''
}

function maskDate(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 8)
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter((x) => x.length > 0).join('.')
}

function dateMessage(text: string, mode: 'birth' | 'any', required: boolean, complete: boolean): string | null {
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

function DateField({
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

function NameField({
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

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="panel corners empty-state">
      <div className="cap">{title}</div>
      <p>{text}</p>
    </div>
  )
}

function Master({ n }: { n: number }) {
  return isMaster(n) ? <span className="master">мастер</span> : null
}

function Fold({ label, text }: { label: string; text: string }) {
  const [on, setOn] = useState(false)
  return (
    <div className="fold">
      <button type="button" className="fold-h" aria-expanded={on} onClick={() => setOn(!on)}>
        <span className="fold-mark">{on ? '−' : '+'}</span>
        {label}
      </button>
      {on && <div className="fold-b">{text}</div>}
    </div>
  )
}

function MeaningFolds({ meaning }: { meaning: FullMeaning }) {
  return (
    <div className="fold-list">
      <Fold label="Сильные стороны" text={meaning.strengths} />
      <Fold label="Слабые стороны" text={meaning.weaknesses} />
      <Fold label="Карьера" text={meaning.career} />
      <Fold label="Отношения" text={meaning.relations} />
    </div>
  )
}

function NumberBlock({ label, value, meaning }: { label: string; value: number; meaning: FullMeaning }) {
  return (
    <div className="panel corners">
      <div className="readout">
        <div>
          <div className="cap">{label}</div>
          <div className="title">
            {meaning.title}
            <Master n={value} />
          </div>
          <p className="lead">{meaning.lead}</p>
        </div>
        <div className="fig">{value}</div>
      </div>
      <MeaningFolds meaning={meaning} />
    </div>
  )
}

function NumberRow({ label, value, meaning }: { label: string; value: number; meaning: FullMeaning }) {
  return (
    <div>
      <div className="row">
        <div>
          <div className="cap">{label}</div>
          <div className="title">
            {meaning.title}
            <Master n={value} />
          </div>
          <p>{meaning.lead}</p>
        </div>
        <div className="fig">{value}</div>
      </div>
      <MeaningFolds meaning={meaning} />
    </div>
  )
}

function ShareButton({ title, text }: { title: string; text: string }) {
  const [note, setNote] = useState('')
  const onShare = async () => {
    const r = await shareText(title, text)
    if (r === 'copied') {
      setNote('Скопировано')
      window.setTimeout(() => setNote(''), 2200)
    } else if (r === 'failed') {
      setNote('Не удалось поделиться')
      window.setTimeout(() => setNote(''), 2200)
    }
  }
  return (
    <div className="share-wrap">
      <button type="button" className="share-btn" onClick={onShare}>
        <svg viewBox="0 0 24 24">
          <circle cx="18" cy="5" r="2.5" />
          <circle cx="6" cy="12" r="2.5" />
          <circle cx="18" cy="19" r="2.5" />
          <path d="M8.2 10.8 15.8 6.2M8.2 13.2l7.6 4.6" />
        </svg>
        Текст
      </button>
      {note && <div className="toast">{note}</div>}
    </div>
  )
}

function ageRange(p: CyclePeriod): string {
  return p.toAge == null ? `${p.fromAge}+ лет` : `${p.fromAge}–${p.toAge} лет`
}

function CyclesBlock({ birth, today }: { birth: string; today: string }) {
  const d = parseDate(birth)
  const t = parseDate(today)
  if (!d || !t) return null
  const cycles = lifeCycles(d)
  const age = ageOn(d, t)
  const cur = currentPeriodIndex(cycles, age)
  return (
    <div className="panel">
      <div className="cap" style={{ marginBottom: 10 }}>
        Пинакли и вызовы
      </div>
      <div className="axis" aria-hidden="true">
        {cycles.periods.map((p) => (
          <i key={p.index} className={p.index === cur ? 'on' : ''} />
        ))}
      </div>
      {cycles.periods.map((p) => {
        const pin = PINNACLE[p.pinnacle] ?? { title: String(p.pinnacle), text: '' }
        const ch = CHALLENGE[p.challenge] ?? { title: String(p.challenge), text: '' }
        return (
          <div className={`period${p.index === cur ? ' on' : ''}`} key={p.index}>
            <div>
              <div className="ages">
                Период {p.index} · {ageRange(p)}
                {p.index === cur ? ' · сейчас' : ''}
              </div>
              <div className="pt">{pin.title}</div>
            </div>
            <div>
              <div className="pl">пинакль</div>
              <div className="pv">{p.pinnacle}</div>
            </div>
            <div>
              <div className="pl">вызов</div>
              <div className="cv">{p.challenge}</div>
            </div>
            <p>
              {pin.text} {ch.title}: {ch.text}
            </p>
          </div>
        )
      })}
    </div>
  )
}

function KarmaBlock({ debts }: { debts: KarmicDebt[] }) {
  if (!debts.length) {
    return (
      <div className="panel">
        <div className="cap">Кармические долги</div>
        <p className="lead">Явных долгов 13, 14, 16 или 19 в расчёте не найдено.</p>
      </div>
    )
  }
  return (
    <div className="panel">
      <div className="cap" style={{ marginBottom: 6 }}>
        Кармические долги
      </div>
      {debts.map((k, i) => {
        const m = KARMIC[k.code]
        return (
          <div className="karma" key={i}>
            <div>
              <b>{k.code}</b>
              {' · '}
              {KARMIC_SOURCE[k.source]} · {m.title}
            </div>
            <p>{m.text}</p>
          </div>
        )
      })}
    </div>
  )
}

function MiniMatrix({ birth, label }: { birth: string; label: string }) {
  const d = parseDate(birth)
  const m = d ? psychoMatrix(d) : null
  const order = [1, 4, 7, 2, 5, 8, 3, 6, 9]
  if (!m) {
    return (
      <div>
        <div className="cap">{label}</div>
        <p className="hint">Нет даты</p>
      </div>
    )
  }
  return (
    <div>
      <div className="cap">{label}</div>
      <table className="matrix mini">
        <tbody>
          {[0, 1, 2].map((r) => (
            <tr key={r}>
              {order.slice(r * 3, r * 3 + 3).map((n) => {
                const count = m.cells[n - 1]
                return (
                  <td key={n} className={count === 0 ? 'empty' : ''}>
                    <div className="digits">{count === 0 ? '—' : String(n).repeat(count)}</div>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ProfileBar({
  profiles,
  activeId,
  onSelect,
  onRemove,
  onAdd,
}: {
  profiles: Profile[]
  activeId: string
  onSelect: (id: string) => void
  onRemove: (id: string) => void
  onAdd: () => void
}) {
  return (
    <div className="slots">
      {profiles.map((p) => (
        <button
          key={p.id}
          type="button"
          className={`chip${p.id === activeId ? ' on' : ''}`}
          onClick={() => onSelect(p.id)}
        >
          {p.label}
          {!p.isSelf && p.id === activeId && (
            <span
              className="chip-x"
              role="button"
              aria-label="Удалить профиль"
              onClick={(e) => {
                e.stopPropagation()
                onRemove(p.id)
              }}
            >
              ×
            </span>
          )}
        </button>
      ))}
      <button type="button" className="chip add" onClick={onAdd} aria-label="Добавить профиль">
        +
      </button>
    </div>
  )
}

function AddProfileCard({
  onSave,
  onCancel,
}: {
  onSave: (p: Profile) => void
  onCancel: () => void
}) {
  const [name, setName] = useState('')
  const [birth, setBirth] = useState('')
  const [label, setLabel] = useState('')
  const [tried, setTried] = useState(false)
  const nameErr = !name.trim() ? 'Укажите имя' : nameNumbers(name) ? null : 'Введите имя буквами (кириллица или латиница)'
  const save = () => {
    setTried(true)
    if (nameErr || !parseDate(birth)) return
    onSave(newProfile(name.trim(), birth, label || undefined))
  }
  return (
    <div className="panel">
      <div className="cap" style={{ marginBottom: 8 }}>
        Новый профиль
      </div>
      <div className="field">
        <label>Короткое имя</label>
        <input type="text" value={label} placeholder="Например: Мама" onChange={(e) => setLabel(e.target.value)} />
      </div>
      <NameField label="Имя и фамилия" value={name} onChange={setName} error={tried ? nameErr : null} />
      <DateField label="Дата рождения" value={birth} onChange={setBirth} mode="birth" required={tried} />
      <div className="btn-row">
        <button type="button" className="btn primary" onClick={save}>
          Сохранить
        </button>
        <button type="button" className="ghost-btn" onClick={onCancel}>
          Отмена
        </button>
      </div>
    </div>
  )
}

function Letters({ name }: { name: string }) {
  const nn = nameNumbers(name)
  if (!nn) return null
  return (
    <div className="panel">
      <div className="cap" style={{ marginBottom: 8 }}>
        Разбор имени
      </div>
      <div className="letters">
        {nn.letters.map((l, i) => (
          <div key={i} className={`letter ${l.kind}`}>
            <b>{l.char}</b>
            <small>{l.value}</small>
          </div>
        ))}
      </div>
      <div className="legend">
        <span>акцент — гласные, душа</span>
        <span>остальные — согласные, личность</span>
      </div>
    </div>
  )
}

function birthShare(name: string, birth: string): string | null {
  const d = parseDate(birth)
  if (!d) return null
  const lp = lifePathNumber(d)
  const bd = birthdayNumber(d)
  const cycles = lifeCycles(d)
  const debts = karmicDebts(d, name)
  const mat = name ? maturityNumber(d, name) : null
  const who = name || 'Профиль'
  const lines = [
    'Нумероскоп — числа по дате рождения',
    `${who} · ${formatDate(d)}`,
    '',
    `Число жизненного пути: ${lp} — ${LIFE_PATH[lp].title}`,
    LIFE_PATH[lp].lead,
    '',
    `Число дня рождения: ${bd} — ${BIRTHDAY[bd].title}`,
    BIRTHDAY[bd].text,
  ]
  if (mat != null) {
    lines.push('', `Число зрелости: ${mat} — ${MATURITY[mat].title}`, MATURITY[mat].text)
  }
  if (debts.length) {
    lines.push('', 'Кармические долги:')
    debts.forEach((k) => lines.push(`${k.code} (${KARMIC_SOURCE[k.source]}) — ${KARMIC[k.code].text}`))
  }
  lines.push('', 'Пинакли и вызовы:')
  cycles.periods.forEach((p) => {
    lines.push(`Период ${p.index} (${ageRange(p)}): пинакль ${p.pinnacle}, вызов ${p.challenge}`)
  })
  return lines.join('\n')
}

function nameShare(name: string): string | null {
  const nn = nameNumbers(name)
  if (!nn) return null
  return [
    'Нумероскоп — числа по имени',
    name,
    '',
    `Число судьбы: ${nn.destiny} — ${DESTINY[nn.destiny].title}`,
    DESTINY[nn.destiny].lead,
    '',
    `Число души: ${nn.soul} — ${SOUL[nn.soul].title}`,
    SOUL[nn.soul].lead,
    '',
    `Число личности: ${nn.personality} — ${PERSONALITY[nn.personality].title}`,
    PERSONALITY[nn.personality].lead,
  ].join('\n')
}

function BirthScreen({ birth, setBirth, name }: { birth: string; setBirth: (v: string) => void; name: string }) {
  const d = parseDate(birth)
  const text = birthShare(name, birth)
  const mat = d && name ? maturityNumber(d, name) : null
  const debts = d ? karmicDebts(d, name) : []
  return (
    <>
      <div className="panel">
        <DateField label="Дата рождения" value={birth} onChange={setBirth} mode="birth" />
      </div>
      {d ? (
        <>
          <NumberBlock label="Число жизненного пути" value={lifePathNumber(d)} meaning={LIFE_PATH[lifePathNumber(d)]} />
          <div className="panel pad">
            <div className="row">
              <div>
                <div className="cap">Число дня рождения</div>
                <div className="title">
                  {BIRTHDAY[birthdayNumber(d)].title}
                  <Master n={birthdayNumber(d)} />
                </div>
                <p>{BIRTHDAY[birthdayNumber(d)].text}</p>
              </div>
              <div className="fig">{birthdayNumber(d)}</div>
            </div>
          </div>
          {mat != null && (
            <div className="panel">
              <div className="readout">
                <div>
                  <div className="cap">Число зрелости</div>
                  <div className="title">{MATURITY[mat].title}</div>
                  <p className="lead">{MATURITY[mat].text}</p>
                </div>
                <div className="fig">{mat}</div>
              </div>
            </div>
          )}
          <KarmaBlock debts={debts} />
          <CyclesBlock birth={birth} today={todayISO()} />
          {text && <ShareButton title="Нумероскоп — дата рождения" text={text} />}
        </>
      ) : (
        <EmptyState title="Нет даты" text="Укажите дату рождения, чтобы увидеть ваши числа." />
      )}
    </>
  )
}

function NameScreen({ name, setName }: { name: string; setName: (v: string) => void }) {
  const nn = nameNumbers(name)
  const text = nameShare(name)
  const [brand, setBrand] = useState('')
  const [brandTried, setBrandTried] = useState(false)
  const expr = expressionNumber(brand)
  const brandErr = brandTried && !expr ? 'Введите буквы или цифры — бренд, ник, адрес или телефон' : null
  const brandInfo = expr != null ? BRAND[expr] : null
  return (
    <>
      <div className="panel">
        <NameField label="Имя и фамилия" value={name} onChange={setName} />
      </div>
      {nn ? (
        <>
          <NumberBlock label="Число судьбы (выражения)" value={nn.destiny} meaning={DESTINY[nn.destiny]} />
          <div className="panel pad">
            <NumberRow label="Число души (гласные)" value={nn.soul} meaning={SOUL[nn.soul]} />
            <NumberRow label="Число личности (согласные)" value={nn.personality} meaning={PERSONALITY[nn.personality]} />
          </div>
          <Letters name={name} />
          {text && <ShareButton title="Нумероскоп — имя" text={text} />}
        </>
      ) : (
        <EmptyState title="Нет имени" text="Введите имя кириллицей или латиницей." />
      )}
      <h3 className="section-title">Бренд, ник, адрес, телефон</h3>
      <div className="panel">
        <NameField
          label="Свободный текст или цифры"
          value={brand}
          onChange={(v) => {
            setBrand(v)
            if (v.trim().length > 0) setBrandTried(true)
          }}
          placeholder="Например: Aurora, @nick, Ленина 15, +7 916 123 45 67"
          error={brandErr}
        />
      </div>
      {brandInfo && expr != null ? (
        <div className="panel corners">
          <div className="readout">
            <div>
              <div className="cap">Число выражения</div>
              <div className="title">
                {brandInfo.title}
                <Master n={expr} />
              </div>
              <p className="lead">{brandInfo.text}</p>
            </div>
            <div className="fig">{expr}</div>
          </div>
        </div>
      ) : (
        brand.trim() === '' && (
          <EmptyState title="Проверка имени" text="Введите бренд, ник, адрес или номер телефона, чтобы увидеть число выражения." />
        )
      )}
    </>
  )
}

function CompatScreen({
  a,
  b,
  setA,
  setB,
}: {
  a: Profile
  b: Profile
  setA: (patch: Partial<Profile>) => void
  setB: (patch: Partial<Profile>) => void
}) {
  const da = parseDate(a.birth)
  const db = parseDate(b.birth)
  const na = nameNumbers(a.name)
  const nb = nameNumbers(b.name)
  const ready = da && db && na && nb
  const res =
    ready && da && na && db && nb
      ? compatibility(lifePathNumber(da), na.destiny, lifePathNumber(db), nb.destiny, na.soul, nb.soul, na.personality, nb.personality)
      : null
  const filled = Boolean((a.name || a.birth) && (b.name || b.birth))
  const [editing, setEditing] = useState(!filled)
  const text =
    res && da && db && na && nb
      ? [
          'Нумероскоп — совместимость',
          `${a.name || a.label} и ${b.name || b.label}`,
          '',
          `${res.total}% — ${COMPAT_LEVEL[res.level].title}`,
          COMPAT_LEVEL[res.level].text,
          '',
          `Жизненный путь: ${lifePathNumber(da)} и ${lifePathNumber(db)} · ${res.lifePath}%`,
          `Судьба: ${na.destiny} и ${nb.destiny} · ${res.destiny}%`,
          `Душа: ${na.soul} и ${nb.soul} · ${res.soul}%`,
          `Личность: ${na.personality} и ${nb.personality} · ${res.personality}%`,
        ].join('\n')
      : null
  return (
    <>
      {editing || !filled ? (
        <div className="panel">
          <div className="person-tag">
            <span>A</span>
            {a.label || 'Первый человек'}
          </div>
          <DateField label="Дата рождения" value={a.birth} onChange={(v) => setA({ birth: v })} mode="birth" />
          <NameField label="Имя и фамилия" value={a.name} onChange={(v) => setA({ name: v })} />
          <div className="hair" />
          <div className="person-tag">
            <span>B</span>
            {b.label || 'Второй человек'}
          </div>
          <DateField label="Дата рождения" value={b.birth} onChange={(v) => setB({ birth: v })} mode="birth" />
          <NameField label="Имя и фамилия" value={b.name} onChange={(v) => setB({ name: v })} />
          {filled && (
            <div className="btn-row">
              <button type="button" className="ghost-btn" onClick={() => setEditing(false)}>
                Готово
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="panel identity">
          <div>
            <div className="who">{a.name || a.label}</div>
            <div className="who">{b.name || b.label}</div>
            <div className="when">
              {da ? formatDate(da) : '—'} · {db ? formatDate(db) : '—'}
            </div>
          </div>
          <button type="button" className="ghost-btn" onClick={() => setEditing(true)}>
            Изменить
          </button>
        </div>
      )}
      {res && da && db && na && nb ? (
        <>
          <div className="panel corners">
            <div className="readout">
              <div>
                <div className="cap">Совместимость</div>
                <div className="title">{COMPAT_LEVEL[res.level].title}</div>
                <p className="lead">{COMPAT_LEVEL[res.level].text}</p>
              </div>
              <div className="fig">{res.total}%</div>
            </div>
          </div>
          <div className="panel pad">
            <div className="cap" style={{ paddingTop: 12 }}>
              Разбор по аспектам
            </div>
            {(
              [
                ['Жизненный путь', lifePathNumber(da), lifePathNumber(db), res.lifePath],
                ['Судьба', na.destiny, nb.destiny, res.destiny],
                ['Душа', na.soul, nb.soul, res.soul],
                ['Личность', na.personality, nb.personality, res.personality],
              ] as [string, number, number, number][]
            ).map((row) => (
              <div className="aspect" key={row[0]}>
                <div className="an">{row[0]}</div>
                <div className="av">{row[1]}</div>
                <div className="av">{row[2]}</div>
                <div className="sc">{row[3]}%</div>
                <div className="meter">
                  <i style={{ width: `${row[3]}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="section-title">Матрицы рядом</div>
          <div className="dual">
            <MiniMatrix birth={a.birth} label={a.name || a.label || 'A'} />
            <MiniMatrix birth={b.birth} label={b.name || b.label || 'B'} />
          </div>
          {text && <ShareButton title="Нумероскоп — совместимость" text={text} />}
        </>
      ) : (
        <EmptyState title="Недостаточно данных" text="Заполните дату рождения и имя обоих людей." />
      )}
    </>
  )
}

function MatrixScreen({ birth, name }: { birth: string; name: string }) {
  const d = parseDate(birth)
  const m = d ? psychoMatrix(d) : null
  const order = [1, 4, 7, 2, 5, 8, 3, 6, 9]
  const text =
    d && m
      ? [
          'Нумероскоп — матрица Пифагора',
          `${name || 'Профиль'} · ${formatDate(d)}`,
          '',
          `Рабочие числа: ${m.working.first}, ${m.working.second}, ${m.working.third}, ${m.working.fourth}`,
          '',
          ...MATRIX_CELLS.map((c) => `${c.digit} · ${c.name}: ${m.cells[c.digit - 1]} — ${cellText(c.digit, m.cells[c.digit - 1])}`),
        ].join('\n')
      : null
  return (
    <>
      {d && m ? (
        <>
          <div className="cap" style={{ marginBottom: 8 }}>
            Квадрат Пифагора · {formatDate(d)}
          </div>
          <table className="matrix">
            <tbody>
              {[0, 1, 2].map((r) => (
                <tr key={r}>
                  {order.slice(r * 3, r * 3 + 3).map((n) => {
                    const count = m.cells[n - 1]
                    const info = MATRIX_CELLS[n - 1]
                    return (
                      <td key={n} className={count === 0 ? 'empty' : ''}>
                        <div className="digits">{count === 0 ? '—' : String(n).repeat(count)}</div>
                        <span className="name">{info.name}</span>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="working">
            {[m.working.first, m.working.second, m.working.third, m.working.fourth].map((w, i) => (
              <div key={i}>
                <b>{w}</b>
                <small>{i + 1}-е доп.</small>
              </div>
            ))}
          </div>
          <h3 className="section-title">Ячейки</h3>
          <div className="panel pad">
            {MATRIX_CELLS.map((c) => (
              <div className="line-row" key={c.digit}>
                <div className="ln">
                  {c.digit} · {c.name}
                  <small>{cellText(c.digit, m.cells[c.digit - 1])}</small>
                </div>
                <div className="lv">{m.cells[c.digit - 1]}</div>
              </div>
            ))}
          </div>
          <h3 className="section-title">Линии</h3>
          <div className="panel pad">
            {MATRIX_LINES.map((l) => {
              const v = m.lines[l.key as keyof typeof m.lines]
              return (
                <div className="line-row" key={l.key}>
                  <div className="ln">
                    {l.name}
                    <small>{lineText(l.key, v)}</small>
                  </div>
                  <div className="lv">{v}</div>
                </div>
              )
            })}
          </div>
          {text && <ShareButton title="Нумероскоп — матрица Пифагора" text={text} />}
        </>
      ) : (
        <EmptyState title="Нет даты" text="Укажите дату рождения в профиле, чтобы построить матрицу." />
      )}
    </>
  )
}

function ForecastScreen({
  birth,
  name,
  target,
  setTarget,
}: {
  birth: string
  name: string
  target: string
  setTarget: (v: string) => void
}) {
  const b = parseDate(birth)
  const t = parseDate(target)
  const f = b && t ? forecast(b, t) : null
  const week = t ? Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(t), i)) : []
  const text =
    f && t
      ? [
          'Нумероскоп — прогноз',
          `${name || 'Профиль'}`,
          `На дату ${formatDate(t)}`,
          '',
          `Личный год: ${f.personalYear} — ${PERSONAL_YEAR[f.personalYear].title}`,
          PERSONAL_YEAR[f.personalYear].lead,
          '',
          `Личный месяц: ${f.personalMonth} — ${PERSONAL_MONTH[f.personalMonth].title}`,
          PERSONAL_MONTH[f.personalMonth].lead,
          '',
          `Личный день: ${f.personalDay} — ${PERSONAL_DAY[f.personalDay].title}`,
          PERSONAL_DAY[f.personalDay].lead,
        ].join('\n')
      : null
  const toIso = (d: { day: number; month: number; year: number }) =>
    `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`
  return (
    <>
      <div className="panel">
        <DateField label="Дата прогноза" value={target} onChange={setTarget} />
      </div>
      {b && t && f ? (
        <>
          <div className="cap" style={{ marginBottom: 8 }}>
            Неделя
          </div>
          <div className="strip-wrap">
            <div className="strip">
              {week.map((d) => {
                const day = forecast(b, d).personalDay
                const iso = toIso(d)
                return (
                  <button type="button" key={iso} className={`strip-item${iso === target ? ' on' : ''}`} onClick={() => setTarget(iso)}>
                    <small>{WEEKDAYS_RU[new Date(d.year, d.month - 1, d.day).getDay()]}</small>
                    <span>{d.day}</span>
                    <b>{day}</b>
                  </button>
                )
              })}
            </div>
          </div>
          <div className="cap" style={{ marginBottom: 8 }}>
            Месяцы {t.year} года
          </div>
          <div className="strip-wrap">
            <div className="strip months">
              {Array.from({ length: 12 }, (_, i) => {
                const month = i + 1
                const md = clampDay(t.year, month, t.day)
                const num = forecast(b, md).personalMonth
                return (
                  <button
                    type="button"
                    key={month}
                    className={`strip-item${t.month === month ? ' on' : ''}`}
                    onClick={() => setTarget(toIso(md))}
                  >
                    <small>{MONTHS_RU[i]}</small>
                    <b>{num}</b>
                  </button>
                )
              })}
            </div>
          </div>
          <NumberBlock label={`Личный год · ${t.year}`} value={f.personalYear} meaning={PERSONAL_YEAR[f.personalYear]} />
          <div className="panel pad">
            <NumberRow label="Личный месяц" value={f.personalMonth} meaning={PERSONAL_MONTH[f.personalMonth]} />
            <NumberRow label={`Личный день · ${formatDate(t)}`} value={f.personalDay} meaning={PERSONAL_DAY[f.personalDay]} />
          </div>
          {text && <ShareButton title="Нумероскоп — прогноз" text={text} />}
        </>
      ) : (
        <EmptyState title="Нет даты" text="Укажите дату рождения в профиле и дату прогноза." />
      )}
    </>
  )
}

function PortraitScreen({ profile, onChange }: { profile: Profile; onChange: (patch: Partial<Profile>) => void }) {
  const d = parseDate(profile.birth)
  const nn = nameNumbers(profile.name)
  const today = parseDate(todayISO())!
  const f = d ? forecast(d, today) : null
  const mat = d && profile.name ? maturityNumber(d, profile.name) : null
  const debts = d ? karmicDebts(d, profile.name) : []
  const filled = Boolean(profile.name || profile.birth)
  const [editing, setEditing] = useState(!filled)
  const [note, setNote] = useState('')
  const lp = d ? lifePathNumber(d) : null
  const stats: { cap: string; value: number; title: string }[] = []
  if (d) {
    stats.push({ cap: 'Путь', value: lifePathNumber(d), title: LIFE_PATH[lifePathNumber(d)].title })
    stats.push({ cap: 'День', value: birthdayNumber(d), title: BIRTHDAY[birthdayNumber(d)].title })
  }
  if (nn) {
    stats.push({ cap: 'Судьба', value: nn.destiny, title: DESTINY[nn.destiny].title })
    stats.push({ cap: 'Душа', value: nn.soul, title: SOUL[nn.soul].title })
    stats.push({ cap: 'Личность', value: nn.personality, title: PERSONALITY[nn.personality].title })
  }
  const exportPng = async () => {
    const cycles = d ? lifeCycles(d) : null
    const age = d ? ageOn(d, today) : 0
    const cur = cycles ? currentPeriodIndex(cycles, age) : 1
    const blob = await renderPortraitPng(
      {
        name: profile.name || profile.label,
        date: d ? formatDate(d) : '',
        lifePath: lp,
        lifeTitle: lp != null ? LIFE_PATH[lp].title : '',
        birthday: d ? birthdayNumber(d) : null,
        birthdayTitle: d ? BIRTHDAY[birthdayNumber(d)].title : '',
        destiny: nn ? nn.destiny : null,
        destinyTitle: nn ? DESTINY[nn.destiny].title : '',
        soul: nn ? nn.soul : null,
        soulTitle: nn ? SOUL[nn.soul].title : '',
        personality: nn ? nn.personality : null,
        personalityTitle: nn ? PERSONALITY[nn.personality].title : '',
        maturity: mat,
        maturityTitle: mat != null ? MATURITY[mat].title : '',
        karmic: debts.map((k) => `${k.code} · ${KARMIC_SOURCE[k.source]} · ${KARMIC[k.code].title}`),
        periods: cycles
          ? cycles.periods.map((p) => ({
              label: `П${p.index} ${ageRange(p)}`,
              pinnacle: p.pinnacle,
              challenge: p.challenge,
              current: p.index === cur,
            }))
          : [],
        todayLabel: `Сегодня · ${formatDate(today)}`,
        todayDay: f ? f.personalDay : null,
        todayTitle: f ? PERSONAL_DAY[f.personalDay].title : '',
        yearLabel: f ? `Личный год ${today.year}: ${f.personalYear} — ${PERSONAL_YEAR[f.personalYear].title}` : '',
      },
      readTheme(),
    )
    const r = await sharePng(blob, 'numeroscope-portrait.png', 'Нумероскоп — портрет')
    if (r === 'saved') setNote('Изображение сохранено')
    else if (r === 'failed') setNote('Не удалось выгрузить')
    else setNote('')
    if (r === 'saved' || r === 'failed') window.setTimeout(() => setNote(''), 2200)
  }
  const textLines = ['Нумероскоп — мой портрет', `${profile.name || profile.label}${d ? ' · ' + formatDate(d) : ''}`, '']
  if (d && lp != null) {
    textLines.push(`Жизненный путь: ${lp} — ${LIFE_PATH[lp].title}`)
    textLines.push(`День рождения: ${birthdayNumber(d)} — ${BIRTHDAY[birthdayNumber(d)].title}`)
  }
  if (nn) {
    textLines.push(`Судьба: ${nn.destiny} — ${DESTINY[nn.destiny].title}`)
    textLines.push(`Душа: ${nn.soul} — ${SOUL[nn.soul].title}`)
    textLines.push(`Личность: ${nn.personality} — ${PERSONALITY[nn.personality].title}`)
  }
  if (mat != null) textLines.push(`Зрелость: ${mat} — ${MATURITY[mat].title}`)
  if (f) {
    textLines.push(`Сегодня: день ${f.personalDay} — ${PERSONAL_DAY[f.personalDay].title}`)
  }
  const text = d || nn ? textLines.join('\n') : null
  return (
    <>
      {editing || !filled ? (
        <div className="panel">
          <NameField
            label="Имя и фамилия"
            value={profile.name}
            onChange={(v) => onChange({ name: v, label: profile.isSelf ? 'Я' : firstWord(v) || profile.label })}
          />
          <DateField label="Дата рождения" value={profile.birth} onChange={(v) => onChange({ birth: v })} mode="birth" />
          {filled && (
            <button type="button" className="ghost-btn" onClick={() => setEditing(false)}>
              Готово
            </button>
          )}
        </div>
      ) : (
        <div className="panel identity">
          <div>
            <div className="who">{profile.name || profile.label}</div>
            <div className="when">{d ? formatDate(d) : 'Дата не указана'}</div>
          </div>
          <button type="button" className="ghost-btn" onClick={() => setEditing(true)}>
            Изменить
          </button>
        </div>
      )}
      {stats.length > 0 && (
        <div className="panel flat">
          <div className={`stats${stats.length === 5 ? ' five' : ''}`}>
            {stats.map((s) => (
              <div className="stat" key={s.cap}>
                <span className="fig">{s.value}</span>
                <span className="cap">{s.cap}</span>
                <span className="sub">
                  {s.title}
                  <Master n={s.value} />
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      {mat != null && (
        <div className="panel">
          <div className="readout">
            <div>
              <div className="cap">Число зрелости</div>
              <div className="title">{MATURITY[mat].title}</div>
              <p className="lead">{MATURITY[mat].text}</p>
            </div>
            <div className="fig">{mat}</div>
          </div>
        </div>
      )}
      {d && <KarmaBlock debts={debts} />}
      {d && <CyclesBlock birth={profile.birth} today={todayISO()} />}
      {f && (
        <div className="panel today">
          <div className="fig">{f.personalDay}</div>
          <div>
            <div className="cap">Сегодня · {formatDate(today)} · личный день</div>
            <div className="title" style={{ fontSize: 16, fontWeight: 600, marginTop: 2 }}>
              {PERSONAL_DAY[f.personalDay].title}
            </div>
            <p className="lead">
              Личный год {today.year}: {f.personalYear} — {PERSONAL_YEAR[f.personalYear].title}
            </p>
          </div>
        </div>
      )}
      <div className="share-wrap">
        {text && <ShareButton title="Нумероскоп — мой портрет" text={text} />}
        {(d || nn) && (
          <button type="button" className="share-btn primary" onClick={exportPng}>
            Снимок PNG
          </button>
        )}
        {note && <div className="toast">{note}</div>}
      </div>
      {!d && !nn && <EmptyState title="Пустой портрет" text="Заполните имя и дату рождения профиля, чтобы увидеть сводку." />}
    </>
  )
}

function DatesScreen({ birth }: { birth: string }) {
  const today = parseDate(todayISO())!
  const [cursor, setCursor] = useState({ year: today.year, month: today.month })
  const [goal, setGoal] = useState<DayGoal>('money')
  const [picked, setPicked] = useState<number | null>(today.day)
  const d = parseDate(birth)
  const shift = (delta: number) => {
    const dt = new Date(cursor.year, cursor.month - 1 + delta, 1)
    setCursor({ year: dt.getFullYear(), month: dt.getMonth() + 1 })
    setPicked(null)
  }
  const days = d ? monthCalendar(d, cursor.year, cursor.month, goal) : []
  const lead = mondayOffset({ year: cursor.year, month: cursor.month, day: 1 })
  const blanks = lead
  const selected = picked != null ? days.find((x) => x.date.day === picked) : undefined
  const hits = days.filter((x) => x.favorable)
  const isToday = (day: number) => today.year === cursor.year && today.month === cursor.month && today.day === day
  const title = `${MONTHS_FULL_RU[cursor.month - 1]} ${cursor.year}`
  if (!d) {
    return <EmptyState title="Нет даты рождения" text="Укажите дату рождения профиля, чтобы подобрать благоприятные дни." />
  }
  return (
    <>
      <div className="slots" role="group" aria-label="Цель">
        {(Object.keys(DAY_GOALS) as DayGoal[]).map((id) => (
          <button key={id} type="button" className={goal === id ? 'chip on' : 'chip'} onClick={() => setGoal(id)}>
            {DAY_GOALS[id].label}
          </button>
        ))}
      </div>
      <p className="screen-sub" style={{ marginTop: -8 }}>{DAY_GOALS[goal].hint}</p>
      <div className="cal-nav">
        <button type="button" aria-label="Предыдущий месяц" onClick={() => shift(-1)}>
          ‹
        </button>
        <div className="cap">{title}</div>
        <button type="button" aria-label="Следующий месяц" onClick={() => shift(1)}>
          ›
        </button>
      </div>
      <div className="cal">
        {WEEKDAYS_MON.map((w) => (
          <div className="cal-hd" key={w}>
            {w}
          </div>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <div className="cal-cell blank" key={`b${i}`} />
        ))}
        {days.map((cell) => {
          const on = picked === cell.date.day
          const cls = [
            'cal-cell',
            cell.favorable ? 'hit' : '',
            isToday(cell.date.day) ? 'today' : '',
            on ? 'on' : '',
          ]
            .filter(Boolean)
            .join(' ')
          return (
            <button
              key={cell.date.day}
              type="button"
              className={cls}
              onClick={() => setPicked(cell.date.day)}
              aria-pressed={on}
            >
              <b>{cell.date.day}</b>
              <small>{cell.personalDay}</small>
            </button>
          )
        })}
        {Array.from({ length: (7 - ((blanks + days.length) % 7)) % 7 }, (_, i) => (
          <div className="cal-cell blank" key={`t${i}`} />
        ))}
      </div>
      <div className="cal-leg">
        <span>
          <i />
          Благоприятный день
        </span>
        <span>
          <i className="today-mark" />
          Сегодня
        </span>
      </div>
      {hits.length === 0 && (
        <EmptyState title="Нет совпадений" text={`В этом месяце нет дней с личным числом под цель «${DAY_GOALS[goal].label}».`} />
      )}
      {selected && (
        <div className={`panel ${selected.favorable ? 'corners' : ''}`}>
          <div className="readout">
            <div>
              <div className="cap">
                {formatDate(selected.date)}
                {selected.favorable ? ' · подходит' : ' · другое число'}
              </div>
              <div className="title">
                {PERSONAL_DAY[selected.personalDay].title}
                <Master n={selected.personalDay} />
              </div>
              <p className="lead">{PERSONAL_DAY[selected.personalDay].lead}</p>
            </div>
            <div className="fig">{selected.personalDay}</div>
          </div>
        </div>
      )}
    </>
  )
}

function Onboarding({ onDone }: { onDone: (name: string, birth: string) => void }) {
  const [name, setName] = useState('')
  const [birth, setBirth] = useState('')
  const [tried, setTried] = useState(false)
  const nameErr = !name.trim() ? 'Укажите имя' : nameNumbers(name) ? null : 'Введите имя буквами (кириллица или латиница)'
  const submit = () => {
    setTried(true)
    if (nameErr || !parseDate(birth)) return
    onDone(name.trim(), birth)
  }
  return (
    <div className="boot">
      <div className="boot-mark" aria-hidden="true" />
      <div className="hud-id">Numeroscope</div>
      <h2 className="screen-title">Добро пожаловать</h2>
      <p className="screen-sub">Имя и дата рождения — создадим профиль «Я».</p>
      <div className="panel corners">
        <NameField label="Имя и фамилия" value={name} onChange={setName} error={tried ? nameErr : null} />
        <DateField label="Дата рождения" value={birth} onChange={setBirth} mode="birth" required={tried} />
      </div>
      <div className="btn-row">
        <button type="button" className="btn primary" onClick={submit}>
          Продолжить
        </button>
      </div>
    </div>
  )
}

export default function App() {
  const [tab, setTab] = useState<Tab>(() => {
    const h = window.location.hash.replace('#', '') as Tab
    return TABS.some((t) => t.id === h) ? h : 'portrait'
  })
  const [theme, setTheme] = useState<Theme>(loadTheme)

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.replace('#', '') as Tab
      if (TABS.some((t) => t.id === h)) setTab(h)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const [profiles, setProfiles] = useState<Profile[]>(() => loadProfiles())
  const [activeId, setActiveId] = useState(() => loadActiveId(loadProfiles()))
  const [partnerId, setPartnerId] = useState(() => loadPartnerId(loadProfiles()))
  const [adding, setAdding] = useState<'active' | 'partner' | null>(null)
  const [target, setTarget] = useState(todayISO())

  useEffect(() => {
    saveProfiles(profiles)
  }, [profiles])
  useEffect(() => {
    saveActiveId(activeId)
  }, [activeId])
  useEffect(() => {
    savePartnerId(partnerId)
  }, [partnerId])

  const active = useMemo(() => profiles.find((p) => p.id === activeId) ?? profiles[0], [profiles, activeId])
  const partner = useMemo(() => {
    if (partnerId) {
      const found = profiles.find((p) => p.id === partnerId)
      if (found) return found
    }
    return { id: '', label: 'Второй человек', name: '', birth: '' }
  }, [profiles, partnerId])

  const patchProfile = (id: string, patch: Partial<Profile>) => {
    if (!id) {
      const created = newProfile(patch.name ?? '', patch.birth ?? '', patch.label)
      setProfiles((list) => [...list, created])
      setPartnerId(created.id)
      return
    }
    setProfiles((list) =>
      list.map((p) => {
        if (p.id !== id) return p
        const next = { ...p, ...patch }
        if (!next.isSelf && patch.name && !patch.label) next.label = firstWord(patch.name) || p.label
        return next
      }),
    )
  }

  const removeProfile = (id: string) => {
    setProfiles((list) => list.filter((p) => p.id !== id))
    if (activeId === id) setActiveId('self')
    if (partnerId === id) setPartnerId('')
  }

  const addAndSelect = (p: Profile, where: 'active' | 'partner') => {
    setProfiles((list) => [...list, p])
    if (where === 'active') setActiveId(p.id)
    else setPartnerId(p.id)
    setAdding(null)
  }

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab])

  const showBar = tab !== 'compat'
  const boot = needsOnboarding(profiles)

  return (
    <div className={boot ? 'hud boot-mode' : 'hud'}>
      <header className="hud-top">
        <div className="hud-top-inner">
          <div className="hud-id">Numeroscope</div>
          <div className="hud-mod">{boot ? 'Старт' : TABS.find((x) => x.id === tab)?.label}</div>
          <div className="seg" role="group" aria-label="Тема">
            <button type="button" className={theme === 'dark' ? 'on' : ''} onClick={() => setTheme('dark')}>
              Тёмн
            </button>
            <button type="button" className={theme === 'light' ? 'on' : ''} onClick={() => setTheme('light')}>
              Светл
            </button>
          </div>
        </div>
        {!boot && (
        <nav className="cmd">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={tab === t.id ? 'on' : ''}
              onClick={() => {
                window.location.hash = t.id
                setTab(t.id)
              }}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </nav>
        )}
      </header>
      {boot ? (
        <Onboarding
          onDone={(name, birth) => {
            setProfiles((list) =>
              list.map((p) => (p.isSelf ? { ...p, name, birth, label: 'Я' } : p)),
            )
            markOnboarded()
          }}
        />
      ) : (
      <main>
        <h2 className="screen-title">{TITLES[tab].title}</h2>
        <p className="screen-sub">{TITLES[tab].sub}</p>
        {showBar && (
          <ProfileBar
            profiles={profiles}
            activeId={activeId}
            onSelect={(id) => {
              setActiveId(id)
              setAdding(null)
            }}
            onRemove={removeProfile}
            onAdd={() => setAdding(adding === 'active' ? null : 'active')}
          />
        )}
        {showBar && adding === 'active' && <AddProfileCard onSave={(p) => addAndSelect(p, 'active')} onCancel={() => setAdding(null)} />}
        {tab === 'compat' && (
          <>
            <div className="cap bar-label">Первый человек</div>
            <ProfileBar
              profiles={profiles}
              activeId={activeId}
              onSelect={(id) => {
                setActiveId(id)
                setAdding(null)
              }}
              onRemove={removeProfile}
              onAdd={() => setAdding(adding === 'active' ? null : 'active')}
            />
            {adding === 'active' && <AddProfileCard onSave={(p) => addAndSelect(p, 'active')} onCancel={() => setAdding(null)} />}
            <div className="cap bar-label">Второй человек</div>
            <ProfileBar
              profiles={profiles}
              activeId={partnerId}
              onSelect={(id) => {
                setPartnerId(id)
                setAdding(null)
              }}
              onRemove={removeProfile}
              onAdd={() => setAdding(adding === 'partner' ? null : 'partner')}
            />
            {adding === 'partner' && <AddProfileCard onSave={(p) => addAndSelect(p, 'partner')} onCancel={() => setAdding(null)} />}
          </>
        )}
        {tab === 'portrait' && <PortraitScreen profile={active} onChange={(patch) => patchProfile(active.id, patch)} />}
        {tab === 'birth' && <BirthScreen birth={active.birth} setBirth={(v) => patchProfile(active.id, { birth: v })} name={active.name} />}
        {tab === 'name' && <NameScreen name={active.name} setName={(v) => patchProfile(active.id, { name: v })} />}
        {tab === 'compat' && (
          <CompatScreen
            a={active}
            b={partner}
            setA={(patch) => patchProfile(active.id, patch)}
            setB={(patch) => patchProfile(partner.id, patch)}
          />
        )}
        {tab === 'matrix' && <MatrixScreen birth={active.birth} name={active.name} />}
        {tab === 'forecast' && (
          <ForecastScreen birth={active.birth} name={active.name} target={target} setTarget={setTarget} />
        )}
        {tab === 'dates' && <DatesScreen birth={active.birth} />}
        <div className="content-end" />
      </main>
      )}
    </div>
  )
}
