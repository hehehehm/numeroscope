import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  WEEKDAYS_RU,
  MONTHS_RU,
  addDays,
  birthdayNumber,
  clampDay,
  compatibility,
  forecast,
  formatDate,
  lifePathNumber,
  nameNumbers,
  parseDate,
  psychoMatrix,
  startOfWeek,
} from './lib/numerology'
import {
  BIRTHDAY,
  COMPAT_LEVEL,
  DESTINY,
  LIFE_PATH,
  MATRIX_CELLS,
  MATRIX_LINES,
  PERSONAL_DAY,
  PERSONAL_MONTH,
  PERSONAL_YEAR,
  PERSONALITY,
  SOUL,
  cellText,
  lineText,
  type Meaning,
} from './lib/meanings'
import {
  firstWord,
  loadActiveId,
  loadPartnerId,
  loadProfiles,
  newProfile,
  saveActiveId,
  savePartnerId,
  saveProfiles,
  type Profile,
} from './lib/profiles'
import { shareText } from './lib/share'

type Tab = 'portrait' | 'birth' | 'name' | 'compat' | 'matrix' | 'forecast'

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
    label: 'Дата',
    icon: (
      <svg viewBox="0 0 24 24">
        <rect x="3" y="5" width="18" height="16" rx="3" />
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
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
      </svg>
    ),
  },
  {
    id: 'matrix',
    label: 'Матрица',
    icon: (
      <svg viewBox="0 0 24 24">
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
      </svg>
    ),
  },
  {
    id: 'forecast',
    label: 'Прогноз',
    icon: (
      <svg viewBox="0 0 24 24">
        <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
        <path d="M17 3v4M15 5h4" />
      </svg>
    ),
  },
]

const TITLES: Record<Tab, { title: string; sub: string }> = {
  portrait: { title: 'Мой портрет', sub: 'Все ключевые числа выбранного профиля' },
  birth: { title: 'Числа по дате рождения', sub: 'Число жизненного пути и число дня рождения' },
  name: { title: 'Числа по имени', sub: 'Судьба, душа и личность по буквам имени' },
  compat: { title: 'Совместимость', sub: 'Сравнение чисел жизненного пути и судьбы двух людей' },
  matrix: { title: 'Матрица Пифагора', sub: 'Психоматрица по методу Александрова' },
  forecast: { title: 'Прогноз', sub: 'Личный год, месяц и день, неделя и месяцы года' },
}

function todayISO(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function isMaster(n: number) {
  return n === 11 || n === 22 || n === 33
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

function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const initial = parseDate(value)
  const [text, setText] = useState(initial ? formatDate(initial) : '')
  useEffect(() => {
    const d = parseDate(value)
    if (d && toISO(text) !== value) setText(formatDate(d))
    if (!value && text && !toISO(text)) return
    if (!value && text && !d) setText('')
  }, [value])
  const onText = (raw: string) => {
    const masked = maskDate(raw)
    setText(masked)
    onChange(toISO(masked))
  }
  return (
    <div className="field">
      <label>{label}</label>
      <div className="date-wrap">
        <input
          className="date-text"
          type="text"
          inputMode="numeric"
          placeholder="дд.мм.гггг"
          value={text}
          onChange={(e) => onText(e.target.value)}
        />
        <label className="date-pick" aria-label="Выбрать дату">
          <svg viewBox="0 0 24 24">
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M3 10h18M8 3v4M16 3v4" />
          </svg>
          <input
            type="date"
            tabIndex={-1}
            value={parseDate(value) ? value : ''}
            min="1900-01-01"
            max="2100-12-31"
            onChange={(e) => {
              onChange(e.target.value)
              const d = parseDate(e.target.value)
              setText(d ? formatDate(d) : '')
            }}
          />
        </label>
      </div>
    </div>
  )
}

function NameField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="field">
      <label>{label}</label>
      <input
        type="text"
        value={value}
        placeholder="Например: Анна Смирнова"
        autoComplete="off"
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

function NumberCard({
  label,
  value,
  meaning,
  delay = 0,
  className = '',
}: {
  label: string
  value: number
  meaning: Meaning
  delay?: number
  className?: string
}) {
  return (
    <div className={`card num-card reveal${className ? ' ' + className : ''}`} style={{ animationDelay: `${delay}ms` }}>
      <div className={`orb${isMaster(value) ? ' master' : ''}`}>
        <b>{value}</b>
      </div>
      <div>
        <div className="num-label">{label}</div>
        <div className="num-title">
          {meaning.title}
          {isMaster(value) && <span className="master-badge">мастер</span>}
        </div>
        <p className="num-text">{meaning.text}</p>
      </div>
    </div>
  )
}

function NumberTile({ label, value, title, delay = 0 }: { label: string; value: number; title: string; delay?: number }) {
  return (
    <div className="tile reveal" style={{ animationDelay: `${delay}ms` }}>
      <div className={`orb compact${isMaster(value) ? ' master' : ''}`}>
        <b>{value}</b>
      </div>
      <div>
        <div className="num-label">{label}</div>
        <div className="tile-title">
          {title}
          {isMaster(value) && <span className="master-badge">мастер</span>}
        </div>
      </div>
    </div>
  )
}

function ShareButton({ title, text }: { title: string; text: string }) {
  const [note, setNote] = useState('')
  const onShare = async () => {
    const r = await shareText(title, text)
    if (r === 'copied') {
      setNote('Скопировано в буфер обмена')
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
        Поделиться
      </button>
      {note && <div className="toast">{note}</div>}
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
    <div className="profiles">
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
  return (
    <div className="card reveal">
      <div className="num-label">Новый профиль</div>
      <div className="field">
        <label>Короткое имя</label>
        <input type="text" value={label} placeholder="Например: Мама" onChange={(e) => setLabel(e.target.value)} />
      </div>
      <NameField label="Имя и фамилия" value={name} onChange={setName} />
      <DateField label="Дата рождения" value={birth} onChange={setBirth} />
      <div className="btn-row">
        <button type="button" className="share-btn" onClick={() => onSave(newProfile(name, birth, label || undefined))}>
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
    <div className="card reveal">
      <div className="num-label">Разбор имени</div>
      <div className="letters">
        {nn.letters.map((l, i) => (
          <div key={i} className={`letter ${l.kind}`}>
            <b>{l.char}</b>
            <small>{l.value}</small>
          </div>
        ))}
      </div>
      <div className="legend">
        <span>
          <i style={{ background: '#f3dfa8' }} />
          гласные — душа
        </span>
        <span>
          <i style={{ background: '#b9a6ff' }} />
          согласные — личность
        </span>
      </div>
    </div>
  )
}

function birthShare(name: string, birth: string): string | null {
  const d = parseDate(birth)
  if (!d) return null
  const lp = lifePathNumber(d)
  const bd = birthdayNumber(d)
  const who = name || 'Профиль'
  return [
    '✦ Нумероскоп — числа по дате рождения',
    `${who} · ${formatDate(d)}`,
    '',
    `Число жизненного пути: ${lp} — ${LIFE_PATH[lp].title}`,
    LIFE_PATH[lp].text,
    '',
    `Число дня рождения: ${bd} — ${BIRTHDAY[bd].title}`,
    BIRTHDAY[bd].text,
  ].join('\n')
}

function nameShare(name: string): string | null {
  const nn = nameNumbers(name)
  if (!nn) return null
  return [
    '✦ Нумероскоп — числа по имени',
    name,
    '',
    `Число судьбы: ${nn.destiny} — ${DESTINY[nn.destiny].title}`,
    DESTINY[nn.destiny].text,
    '',
    `Число души: ${nn.soul} — ${SOUL[nn.soul].title}`,
    SOUL[nn.soul].text,
    '',
    `Число личности: ${nn.personality} — ${PERSONALITY[nn.personality].title}`,
    PERSONALITY[nn.personality].text,
  ].join('\n')
}

function portraitShare(p: Profile): string | null {
  const d = parseDate(p.birth)
  const nn = nameNumbers(p.name)
  if (!d && !nn) return null
  const lines = ['✦ Нумероскоп — мой портрет', `${p.name || p.label}${d ? ' · ' + formatDate(d) : ''}`, '']
  if (d) {
    const lp = lifePathNumber(d)
    const bd = birthdayNumber(d)
    lines.push(`Жизненный путь: ${lp} — ${LIFE_PATH[lp].title}`)
    lines.push(`День рождения: ${bd} — ${BIRTHDAY[bd].title}`)
  }
  if (nn) {
    lines.push(`Судьба: ${nn.destiny} — ${DESTINY[nn.destiny].title}`)
    lines.push(`Душа: ${nn.soul} — ${SOUL[nn.soul].title}`)
    lines.push(`Личность: ${nn.personality} — ${PERSONALITY[nn.personality].title}`)
  }
  if (d) {
    const today = parseDate(todayISO())!
    const f = forecast(d, today)
    lines.push('')
    lines.push(`Сегодня, ${formatDate(today)}`)
    lines.push(`Личный год: ${f.personalYear} — ${PERSONAL_YEAR[f.personalYear].title}`)
    lines.push(`Личный день: ${f.personalDay} — ${PERSONAL_DAY[f.personalDay].title}`)
  }
  return lines.join('\n')
}

function BirthScreen({ birth, setBirth, name }: { birth: string; setBirth: (v: string) => void; name: string }) {
  const d = parseDate(birth)
  const text = birthShare(name, birth)
  return (
    <>
      <div className="card">
        <DateField label="Дата рождения" value={birth} onChange={setBirth} />
      </div>
      {d ? (
        <>
          <NumberCard label="Число жизненного пути" value={lifePathNumber(d)} meaning={LIFE_PATH[lifePathNumber(d)]} delay={60} />
          <NumberCard label="Число дня рождения" value={birthdayNumber(d)} meaning={BIRTHDAY[birthdayNumber(d)]} delay={140} />
          {text && <ShareButton title="Нумероскоп — дата рождения" text={text} />}
        </>
      ) : (
        <p className="hint">Укажите дату рождения, чтобы увидеть ваши числа.</p>
      )}
    </>
  )
}

function NameScreen({ name, setName }: { name: string; setName: (v: string) => void }) {
  const nn = nameNumbers(name)
  const text = nameShare(name)
  return (
    <>
      <div className="card">
        <NameField label="Имя и фамилия" value={name} onChange={setName} />
      </div>
      {nn ? (
        <>
          <NumberCard label="Число судьбы (выражения)" value={nn.destiny} meaning={DESTINY[nn.destiny]} delay={60} />
          <NumberCard label="Число души (гласные)" value={nn.soul} meaning={SOUL[nn.soul]} delay={140} />
          <NumberCard label="Число личности (согласные)" value={nn.personality} meaning={PERSONALITY[nn.personality]} delay={220} />
          <Letters name={name} />
          {text && <ShareButton title="Нумероскоп — имя" text={text} />}
        </>
      ) : (
        <p className="hint">Введите имя кириллицей или латиницей.</p>
      )}
    </>
  )
}

function Ring({ value }: { value: number }) {
  const r = 78
  const c = 2 * Math.PI * r
  return (
    <div className="ring">
      <svg width="180" height="180" viewBox="0 0 180 180">
        <defs>
          <linearGradient id="rg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8b6cf0" />
            <stop offset="100%" stopColor="#f3dfa8" />
          </linearGradient>
        </defs>
        <circle cx="90" cy="90" r={r} stroke="rgba(255,255,255,0.07)" strokeWidth="8" fill="none" />
        <circle
          cx="90"
          cy="90"
          r={r}
          stroke="url(#rg)"
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value / 100)}
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.2,0.8,0.2,1)' }}
        />
        <circle cx="90" cy="90" r={r - 12} stroke="rgba(217,181,107,0.25)" strokeWidth="1" strokeDasharray="2 6" fill="none" />
      </svg>
      <div className="val">{value}%</div>
    </div>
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
  const res = ready ? compatibility(lifePathNumber(da), na.destiny, lifePathNumber(db), nb.destiny) : null
  const text =
    res && da && db && na && nb
      ? [
          '✦ Нумероскоп — совместимость',
          `${a.name || a.label} и ${b.name || b.label}`,
          '',
          `${res.total}% — ${COMPAT_LEVEL[res.level].title}`,
          COMPAT_LEVEL[res.level].text,
          '',
          `Жизненный путь: ${lifePathNumber(da)} и ${lifePathNumber(db)} · ${res.lifePath}%`,
          `Судьба: ${na.destiny} и ${nb.destiny} · ${res.destiny}%`,
        ].join('\n')
      : null
  return (
    <>
      <div className="card">
        <div className="person-tag">
          <span>A</span>
          {a.label || 'Первый человек'}
        </div>
        <DateField label="Дата рождения" value={a.birth} onChange={(v) => setA({ birth: v })} />
        <NameField label="Имя и фамилия" value={a.name} onChange={(v) => setA({ name: v })} />
        <div className="divider" />
        <div className="person-tag">
          <span>B</span>
          {b.label || 'Второй человек'}
        </div>
        <DateField label="Дата рождения" value={b.birth} onChange={(v) => setB({ birth: v })} />
        <NameField label="Имя и фамилия" value={b.name} onChange={(v) => setB({ name: v })} />
      </div>
      {res && da && db && na && nb ? (
        <>
          <div className="card compat-hero reveal" style={{ animationDelay: '80ms' }}>
            <Ring value={res.total} />
            <div className="num-title">{COMPAT_LEVEL[res.level].title}</div>
            <p className="num-text">{COMPAT_LEVEL[res.level].text}</p>
          </div>
          <div className="card reveal" style={{ animationDelay: '160ms' }}>
            <div className="pair-nums">
              <div className="pn">
                <b>{lifePathNumber(da)}</b>
                <small>{a.name || 'Человек A'}</small>
              </div>
              <div className="mid">
                Жизненный
                <br />
                путь · {res.lifePath}%
              </div>
              <div className="pn">
                <b>{lifePathNumber(db)}</b>
                <small>{b.name || 'Человек B'}</small>
              </div>
            </div>
            <div className="bar">
              <i style={{ width: `${res.lifePath}%` }} />
            </div>
            <div style={{ height: 14 }} />
            <div className="pair-nums">
              <div className="pn">
                <b>{na.destiny}</b>
                <small>{a.name || 'Человек A'}</small>
              </div>
              <div className="mid">
                Судьба
                <br />· {res.destiny}%
              </div>
              <div className="pn">
                <b>{nb.destiny}</b>
                <small>{b.name || 'Человек B'}</small>
              </div>
            </div>
            <div className="bar">
              <i style={{ width: `${res.destiny}%` }} />
            </div>
          </div>
          {text && <ShareButton title="Нумероскоп — совместимость" text={text} />}
        </>
      ) : (
        <p className="hint">Заполните дату рождения и имя обоих людей.</p>
      )}
    </>
  )
}

function MatrixCell({ digit, count }: { digit: number; count: number }) {
  const info = MATRIX_CELLS[digit - 1]
  return (
    <div className={`cell${count === 0 ? ' empty' : ''}`}>
      <div className="digits">{count === 0 ? '—' : String(digit).repeat(count)}</div>
      <div className="name">{info.name}</div>
    </div>
  )
}

function MatrixScreen({ birth, name }: { birth: string; name: string }) {
  const d = parseDate(birth)
  const m = d ? psychoMatrix(d) : null
  const order = [1, 4, 7, 2, 5, 8, 3, 6, 9]
  const text =
    d && m
      ? [
          '✦ Нумероскоп — матрица Пифагора',
          `${name || 'Профиль'} · ${formatDate(d)}`,
          '',
          `Рабочие числа: ${m.working.first}, ${m.working.second}, ${m.working.third}, ${m.working.fourth}`,
          '',
          ...MATRIX_CELLS.map((c) => `${c.digit} · ${c.name}: ${m.cells[c.digit - 1]} — ${cellText(c.digit, m.cells[c.digit - 1])}`),
          '',
          ...MATRIX_LINES.map((l) => {
            const v = m.lines[l.key as keyof typeof m.lines]
            return `${l.name}: ${v} — ${lineText(l.key, v)}`
          }),
        ].join('\n')
      : null
  return (
    <>
      {d && m ? (
        <>
          <div className="card reveal">
            <div className="num-label">Квадрат Пифагора · {formatDate(d)}</div>
            <div className="matrix">
              {order.map((n) => (
                <MatrixCell key={n} digit={n} count={m.cells[n - 1]} />
              ))}
            </div>
            <div className="working">
              {[m.working.first, m.working.second, m.working.third, m.working.fourth].map((w, i) => (
                <div key={i}>
                  <b>{w}</b>
                  <small>{i + 1}-е раб.</small>
                </div>
              ))}
            </div>
          </div>
          <h3 className="section-title">Ячейки</h3>
          {MATRIX_CELLS.map((c) => (
            <div className="card line-row" key={c.digit} style={{ marginBottom: 10 }}>
              <div className="ln">
                <b style={{ color: 'var(--gold-light)' }}>
                  {c.digit} · {c.name}
                </b>{' '}
                <span style={{ color: 'var(--muted)', fontSize: 12 }}>({c.trait})</span>
                <small>{cellText(c.digit, m.cells[c.digit - 1])}</small>
              </div>
              <div className="lv">{m.cells[c.digit - 1]}</div>
            </div>
          ))}
          <h3 className="section-title">Линии</h3>
          <div className="card">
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
        <p className="hint">Укажите дату рождения в профиле, чтобы построить матрицу.</p>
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
          '✦ Нумероскоп — прогноз',
          `${name || 'Профиль'}${parseDate(birth) ? ' · ' + formatDate(parseDate(birth)!) : ''}`,
          `На дату ${formatDate(t)}`,
          '',
          `Личный год: ${f.personalYear} — ${PERSONAL_YEAR[f.personalYear].title}`,
          PERSONAL_YEAR[f.personalYear].text,
          '',
          `Личный месяц: ${f.personalMonth} — ${PERSONAL_MONTH[f.personalMonth].title}`,
          PERSONAL_MONTH[f.personalMonth].text,
          '',
          `Личный день: ${f.personalDay} — ${PERSONAL_DAY[f.personalDay].title}`,
          PERSONAL_DAY[f.personalDay].text,
        ].join('\n')
      : null
  const toIso = (d: { day: number; month: number; year: number }) =>
    `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`
  return (
    <>
      <div className="card">
        <DateField label="Дата прогноза" value={target} onChange={setTarget} />
      </div>
      {b && t && f ? (
        <>
          <div className="card reveal">
            <div className="num-label">Неделя</div>
            <div className="strip">
              {week.map((d) => {
                const day = forecast(b, d).personalDay
                const iso = toIso(d)
                const on = iso === target
                return (
                  <button type="button" key={iso} className={`strip-item${on ? ' on' : ''}`} onClick={() => setTarget(iso)}>
                    <small>{WEEKDAYS_RU[d.month ? new Date(d.year, d.month - 1, d.day).getDay() : 0]}</small>
                    <span>{d.day}</span>
                    <b className={isMaster(day) ? 'master' : ''}>{day}</b>
                  </button>
                )
              })}
            </div>
          </div>
          <div className="card reveal" style={{ animationDelay: '80ms' }}>
            <div className="num-label">Месяцы {t.year} года</div>
            <div className="strip months">
              {Array.from({ length: 12 }, (_, i) => {
                const month = i + 1
                const md = clampDay(t.year, month, t.day)
                const num = forecast(b, md).personalMonth
                const on = t.month === month
                return (
                  <button
                    type="button"
                    key={month}
                    className={`strip-item${on ? ' on' : ''}`}
                    onClick={() => setTarget(toIso(md))}
                  >
                    <small>{MONTHS_RU[i]}</small>
                    <b className={isMaster(num) ? 'master' : ''}>{num}</b>
                  </button>
                )
              })}
            </div>
          </div>
          <NumberCard label={`Личный год · ${t.year}`} value={f.personalYear} meaning={PERSONAL_YEAR[f.personalYear]} delay={120} />
          <NumberCard label="Личный месяц" value={f.personalMonth} meaning={PERSONAL_MONTH[f.personalMonth]} delay={180} />
          <NumberCard label={`Личный день · ${formatDate(t)}`} value={f.personalDay} meaning={PERSONAL_DAY[f.personalDay]} delay={240} />
          {text && <ShareButton title="Нумероскоп — прогноз" text={text} />}
        </>
      ) : (
        <p className="hint">Укажите дату рождения в профиле и дату прогноза.</p>
      )}
    </>
  )
}

function PortraitScreen({ profile, onChange }: { profile: Profile; onChange: (patch: Partial<Profile>) => void }) {
  const d = parseDate(profile.birth)
  const nn = nameNumbers(profile.name)
  const today = parseDate(todayISO())!
  const f = d ? forecast(d, today) : null
  const text = portraitShare(profile)
  const filled = Boolean(profile.name || profile.birth)
  const [editing, setEditing] = useState(!filled)
  return (
    <>
      {editing || !filled ? (
        <div className="card">
          <NameField label="Имя и фамилия" value={profile.name} onChange={(v) => onChange({ name: v, label: profile.isSelf ? 'Я' : firstWord(v) || profile.label })} />
          <DateField label="Дата рождения" value={profile.birth} onChange={(v) => onChange({ birth: v })} />
          {filled && (
            <button type="button" className="ghost-btn" onClick={() => setEditing(false)}>
              Готово
            </button>
          )}
        </div>
      ) : (
        <div className="card identity reveal">
          <div>
            <div className="who">{profile.name || profile.label}</div>
            <div className="when">{d ? formatDate(d) : 'Дата не указана'}</div>
          </div>
          <button type="button" className="ghost-btn" onClick={() => setEditing(true)}>
            Изменить
          </button>
        </div>
      )}
      {(d || nn) && (
        <div className="portrait-grid">
          {d && (
            <NumberTile label="Жизненный путь" value={lifePathNumber(d)} title={LIFE_PATH[lifePathNumber(d)].title} delay={40} />
          )}
          {d && (
            <NumberTile label="День рождения" value={birthdayNumber(d)} title={BIRTHDAY[birthdayNumber(d)].title} delay={80} />
          )}
          {nn && <NumberTile label="Судьба" value={nn.destiny} title={DESTINY[nn.destiny].title} delay={120} />}
          {nn && <NumberTile label="Душа" value={nn.soul} title={SOUL[nn.soul].title} delay={160} />}
          {nn && <NumberTile label="Личность" value={nn.personality} title={PERSONALITY[nn.personality].title} delay={200} />}
        </div>
      )}
      {f && (
        <div className="card num-card today-card reveal" style={{ animationDelay: '260ms' }}>
          <div className={`orb${isMaster(f.personalDay) ? ' master' : ''}`}>
            <b>{f.personalDay}</b>
          </div>
          <div>
            <div className="num-label">Сегодня · {formatDate(today)} · личный день</div>
            <div className="num-title">{PERSONAL_DAY[f.personalDay].title}</div>
            <p className="year-line">
              Личный год {today.year}: <b>{f.personalYear}</b> — {PERSONAL_YEAR[f.personalYear].title}
            </p>
          </div>
        </div>
      )}
      {text && <ShareButton title="Нумероскоп — мой портрет" text={text} />}
      {!d && !nn && <p className="hint">Заполните имя и дату рождения профиля «Я», чтобы увидеть портрет.</p>}
    </>
  )
}

export default function App() {
  const [tab, setTab] = useState<Tab>(() => {
    const h = window.location.hash.replace('#', '') as Tab
    return TABS.some((t) => t.id === h) ? h : 'portrait'
  })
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
    window.scrollTo({ top: 0 })
  }, [tab])

  const showBar = tab !== 'compat'
  const showA = tab === 'compat'

  return (
    <div className="app">
      <header className="brand">
        <div className="brand-mark">✦</div>
        <div>
          <h1>Нумероскоп</h1>
          <p>Пифагорейская нумерология</p>
        </div>
      </header>
      <main className="screen" key={tab}>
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
        {showA && (
          <>
            <div className="num-label bar-label">Первый человек</div>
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
            <div className="num-label bar-label">Второй человек</div>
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
        <div className="content-end" />
      </main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`tab${tab === t.id ? ' active' : ''}`}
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
    </div>
  )
}
