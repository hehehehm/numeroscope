import { useEffect, useState, type ReactNode } from 'react'
import {
  birthdayNumber,
  compatibility,
  forecast,
  formatDate,
  lifePathNumber,
  nameNumbers,
  parseDate,
  psychoMatrix,
  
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

type Tab = 'birth' | 'name' | 'compat' | 'matrix' | 'forecast'

const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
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
  birth: { title: 'Числа по дате рождения', sub: 'Число жизненного пути и число дня рождения' },
  name: { title: 'Числа по имени', sub: 'Судьба, душа и личность по буквам имени' },
  compat: { title: 'Совместимость', sub: 'Сравнение чисел жизненного пути и судьбы двух людей' },
  matrix: { title: 'Матрица Пифагора', sub: 'Психоматрица по методу Александрова' },
  forecast: { title: 'Прогноз', sub: 'Личный год, месяц и день на выбранную дату' },
}

function useStored(key: string, initial: string): [string, (v: string) => void] {
  const [value, setValue] = useState(() => {
    try {
      return localStorage.getItem(key) ?? initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, value)
    } catch {
      return
    }
  }, [key, value])
  return [value, setValue]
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
}: {
  label: string
  value: number
  meaning: Meaning
  delay?: number
}) {
  return (
    <div className="card num-card" style={{ animationDelay: `${delay}ms` }}>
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

function BirthScreen({ birth, setBirth }: { birth: string; setBirth: (v: string) => void }) {
  const d = parseDate(birth)
  return (
    <>
      <div className="card">
        <DateField label="Дата рождения" value={birth} onChange={setBirth} />
      </div>
      {d ? (
        <>
          <NumberCard label="Число жизненного пути" value={lifePathNumber(d)} meaning={LIFE_PATH[lifePathNumber(d)]} delay={60} />
          <NumberCard label="Число дня рождения" value={birthdayNumber(d)} meaning={BIRTHDAY[birthdayNumber(d)]} delay={140} />
        </>
      ) : (
        <p className="hint">Укажите дату рождения, чтобы увидеть ваши числа.</p>
      )}
    </>
  )
}

function Letters({ name }: { name: string }) {
  const nn = nameNumbers(name)
  if (!nn) return null
  return (
    <div className="card">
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

function NameScreen({ name, setName }: { name: string; setName: (v: string) => void }) {
  const nn = nameNumbers(name)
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

interface Person {
  birth: string
  setBirth: (v: string) => void
  name: string
  setName: (v: string) => void
}

function PersonInputs({ tag, title, p }: { tag: string; title: string; p: Person }) {
  return (
    <div className="person-grid">
      <div className="person-tag">
        <span>{tag}</span>
        {title}
      </div>
      <DateField label="Дата рождения" value={p.birth} onChange={p.setBirth} />
      <NameField label="Имя и фамилия" value={p.name} onChange={p.setName} />
    </div>
  )
}

function CompatScreen({ a, b }: { a: Person; b: Person }) {
  const da = parseDate(a.birth)
  const db = parseDate(b.birth)
  const na = nameNumbers(a.name)
  const nb = nameNumbers(b.name)
  const ready = da && db && na && nb
  const res = ready ? compatibility(lifePathNumber(da), na.destiny, lifePathNumber(db), nb.destiny) : null
  return (
    <>
      <div className="card">
        <PersonInputs tag="A" title="Первый человек" p={a} />
        <div className="divider" />
        <PersonInputs tag="B" title="Второй человек" p={b} />
      </div>
      {res && da && db && na && nb ? (
        <>
          <div className="card compat-hero">
            <Ring value={res.total} />
            <div className="num-title">{COMPAT_LEVEL[res.level].title}</div>
            <p className="num-text">{COMPAT_LEVEL[res.level].text}</p>
          </div>
          <div className="card">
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

function MatrixScreen({ birth, setBirth }: { birth: string; setBirth: (v: string) => void }) {
  const d = parseDate(birth)
  const m = d ? psychoMatrix(d) : null
  const order = [1, 4, 7, 2, 5, 8, 3, 6, 9]
  return (
    <>
      <div className="card">
        <DateField label="Дата рождения" value={birth} onChange={setBirth} />
      </div>
      {d && m ? (
        <>
          <div className="card">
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
        </>
      ) : (
        <p className="hint">Укажите дату рождения, чтобы построить матрицу.</p>
      )}
    </>
  )
}

function ForecastScreen({
  birth,
  setBirth,
  target,
  setTarget,
}: {
  birth: string
  setBirth: (v: string) => void
  target: string
  setTarget: (v: string) => void
}) {
  const b = parseDate(birth)
  const t = parseDate(target)
  const f = b && t ? forecast(b, t) : null
  return (
    <>
      <div className="card">
        <DateField label="Дата рождения" value={birth} onChange={setBirth} />
        <DateField label="Дата прогноза" value={target} onChange={setTarget} />
      </div>
      {f && t ? (
        <>
          <NumberCard label={`Личный год · ${t.year}`} value={f.personalYear} meaning={PERSONAL_YEAR[f.personalYear]} delay={60} />
          <NumberCard label="Личный месяц" value={f.personalMonth} meaning={PERSONAL_MONTH[f.personalMonth]} delay={140} />
          <NumberCard label={`Личный день · ${formatDate(t)}`} value={f.personalDay} meaning={PERSONAL_DAY[f.personalDay]} delay={220} />
        </>
      ) : (
        <p className="hint">Укажите дату рождения и дату прогноза.</p>
      )}
    </>
  )
}

export default function App() {
  const [tab, setTab] = useState<Tab>(() => {
    const h = window.location.hash.replace('#', '') as Tab
    return TABS.some((t) => t.id === h) ? h : 'birth'
  })
  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.replace('#', '') as Tab
      if (TABS.some((t) => t.id === h)) setTab(h)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const [birth, setBirth] = useStored('ns.birth', '1990-08-15')
  const [name, setName] = useStored('ns.name', 'Анна Смирнова')
  const [birthB, setBirthB] = useStored('ns.birthB', '1988-03-22')
  const [nameB, setNameB] = useStored('ns.nameB', 'Иван Петров')
  const [target, setTarget] = useState(todayISO())

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [tab])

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
        {tab === 'birth' && <BirthScreen birth={birth} setBirth={setBirth} />}
        {tab === 'name' && <NameScreen name={name} setName={setName} />}
        {tab === 'compat' && (
          <CompatScreen
            a={{ birth, setBirth, name, setName }}
            b={{ birth: birthB, setBirth: setBirthB, name: nameB, setName: setNameB }}
          />
        )}
        {tab === 'matrix' && <MatrixScreen birth={birth} setBirth={setBirth} />}
        {tab === 'forecast' && <ForecastScreen birth={birth} setBirth={setBirth} target={target} setTarget={setTarget} />}
      </main>
      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={`tab${tab === t.id ? ' active' : ''}`} onClick={() => {
              window.location.hash = t.id
              setTab(t.id)
            }}>
            {t.icon}
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
