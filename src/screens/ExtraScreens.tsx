import { useEffect, useState } from 'react'
import {
  forecast,
  formatDate,
  lifePathNumber,
  nameNumbers,
  pairScore,
  parseDate,
  psychoMatrix,
} from '../lib/numerology'
import { PERSONAL_DAY, PERSONAL_MONTH, PERSONAL_YEAR } from '../lib/meanings'
import {
  MODE_WEIGHTS,
  arcanaSimilarity,
  balanceNumber,
  destinyMatrix,
  eventValue,
  fitLabel,
  hiddenPassion,
  initialsOf,
  karmicLessons,
  matrixSimilarity,
  nineYearCycle,
  realizationNumber,
  threeLifeCycles,
  universal,
  vedicDestiny,
  vedicName,
  vedicPsychic,
  type CompatMode,
  type EventKind,
} from '../lib/extras'
import {
  ARCANA,
  BALANCE,
  LESSONS,
  LIFE_CYCLE_TEXT,
  PASSION,
  PSYCHO_RICH,
  REALIZATION,
  UNIVERSAL_TEXT,
  VEDIC,
  richIndex,
} from '../lib/texts'
import { FEMALE_NAMES, MALE_NAMES } from '../lib/childNames'
import { applyNotify, dayForecastText, loadNotify, type NotifySettings } from '../lib/notify'
import type { Profile } from '../lib/profiles'
import { DateField, Deck, EmptyState, NameField, todayISO } from '../ui'

function range(from: number, to: number | null): string {
  return to == null ? `${from}+ лет` : `${from}–${to} лет`
}

export function PsychoRich({ birth }: { birth: string }) {
  const d = parseDate(birth)
  if (!d) return null
  const m = psychoMatrix(d)
  const valueOf = (key: string): number => {
    if (key === 'habits') return m.lines.rowStability
    if (key === 'homeStability') return m.lines.rowStability + m.lines.colWealth
    return m.lines[key as keyof typeof m.lines]
  }
  return (
    <>
      <h3 className="section-title">Подробные трактовки линий</h3>
      <div className="rich-list">
        {PSYCHO_RICH.map((l) => {
          const v = valueOf(l.key)
          return (
            <div className="panel pad rich" key={l.key}>
              <div className="rich-head">
                <div>
                  <div className="rich-title">{l.name}</div>
                  <div className="cap">{l.note}</div>
                </div>
                <div className="lv">{v}</div>
              </div>
              <p className="lead">{l.texts[richIndex(l.key, v)]}</p>
            </div>
          )
        })}
      </div>
    </>
  )
}

export function NameExtras({ name, birth }: { name: string; birth: string }) {
  const nn = nameNumbers(name)
  if (!nn) return null
  const d = parseDate(birth)
  const real = d ? realizationNumber(d, name) : null
  const lessons = karmicLessons(name)
  const passion = hiddenPassion(name)
  const balance = balanceNumber(name)
  const ini = initialsOf(name)
  return (
    <>
      <h3 className="section-title">Дополнительные числа имени</h3>
      <Deck>
        <article className={`card${real != null ? ` tint-${real}` : ''}`}>
          <div className="hero">
            <div className="hero-n">{real ?? '—'}</div>
            <div>
              <div className="cap">Число реализации</div>
              <div className="title">Путь + судьба</div>
            </div>
          </div>
          <p className="lead">
            {real != null ? REALIZATION[real] : 'Укажите дату рождения в профиле, чтобы сложить жизненный путь и число судьбы.'}
          </p>
        </article>
        <article className={`card${balance != null ? ` tint-${balance}` : ''}`}>
          <div className="hero">
            <div className="hero-n">{balance ?? '—'}</div>
            <div>
              <div className="cap">Число равновесия</div>
              <div className="title">Инициалы {ini.join(' ')}</div>
            </div>
          </div>
          <p className="lead">{balance != null ? BALANCE[balance] : ''}</p>
        </article>
        <article className={`card${passion.numbers[0] ? ` tint-${passion.numbers[0]}` : ''}`}>
          <div className="hero">
            <div className="hero-n">{passion.numbers.join(' · ')}</div>
            <div>
              <div className="cap">Скрытая страсть</div>
              <div className="title">Встречается {passion.count} раз</div>
            </div>
          </div>
          {passion.numbers.map((n) => (
            <p className="lead" key={n}>
              {PASSION[n]}
            </p>
          ))}
        </article>
      </Deck>
      <h3 className="section-title">Кармические уроки имени</h3>
      <div className="panel pad">
        {lessons.length === 0 ? (
          <p className="lead">В имени есть все цифры от 1 до 9 — явных кармических уроков нет.</p>
        ) : (
          lessons.map((n) => (
            <div className="line-row" key={n}>
              <div className="ln">
                Урок {n}
                <small>{LESSONS[n]}</small>
              </div>
              <div className="lv">{n}</div>
            </div>
          ))
        )}
      </div>
    </>
  )
}

export function CyclesScreen({ birth, target }: { birth: string; target: string }) {
  const d = parseDate(birth)
  const t = parseDate(target) ?? parseDate(todayISO())!
  if (!d) return <EmptyState title="Нет даты" text="Укажите дату рождения в профиле, чтобы увидеть циклы." />
  const cycles = threeLifeCycles(d)
  const today = parseDate(todayISO())!
  let age = today.year - d.year
  if (today.month < d.month || (today.month === d.month && today.day < d.day)) age -= 1
  const nine = nineYearCycle(d, t.year)
  const u = universal(t)
  const names = ['Формирующий', 'Продуктивный', 'Итоговый']
  const src = ['месяц рождения', 'день рождения', 'год рождения']
  return (
    <>
      <h3 className="section-title">Три жизненных цикла</h3>
      <Deck>
        {cycles.map((c) => {
          const on = age >= c.fromAge && (c.toAge == null || age < c.toAge)
          return (
            <article className={`card tint-${c.value}`} key={c.index}>
              <div className="hero">
                <div className="hero-n">{c.value}</div>
                <div>
                  <div className="cap">
                    Цикл {c.index} · {names[c.index - 1]}
                    {on ? ' · сейчас' : ''}
                  </div>
                  <div className="title">{range(c.fromAge, c.toAge)}</div>
                </div>
              </div>
              <p className="lead">
                По {src[c.index - 1]}. {LIFE_CYCLE_TEXT[c.value]}
              </p>
            </article>
          )
        })}
      </Deck>
      <h3 className="section-title">Девятилетний цикл</h3>
      <div className="cycle9">
        {nine.map((y) => (
          <div className={`c9 tint-${y.personalYear}${y.current ? ' on' : ''}`} key={y.year}>
            <small>{y.year}</small>
            <b>{y.personalYear}</b>
          </div>
        ))}
      </div>
      <div className="panel pad">
        {nine
          .filter((y) => y.current)
          .map((y) => (
            <p className="lead" key={y.year}>
              {y.year}: личный год {y.personalYear} — {PERSONAL_YEAR[y.personalYear].title}. {PERSONAL_YEAR[y.personalYear].lead}
            </p>
          ))}
      </div>
      <h3 className="section-title">Универсальные вибрации · {formatDate(t)}</h3>
      <Deck>
        {(
          [
            ['Универсальный год', u.year],
            ['Универсальный месяц', u.month],
            ['Универсальный день', u.day],
          ] as [string, number][]
        ).map(([label, v]) => (
          <article className={`card tint-${v}`} key={label}>
            <div className="hero">
              <div className="hero-n">{v}</div>
              <div>
                <div className="cap">{label}</div>
                <div className="title">{UNIVERSAL_TEXT[v]}</div>
              </div>
            </div>
          </article>
        ))}
      </Deck>
    </>
  )
}

interface Node {
  x: number
  y: number
  v: number
  label: string
  r?: number
}

export function DestinyScreen({ birth }: { birth: string }) {
  const d = parseDate(birth)
  const [pick, setPick] = useState<string>('E')
  if (!d) return <EmptyState title="Нет даты" text="Укажите дату рождения в профиле, чтобы построить матрицу судьбы." />
  const m = destinyMatrix(d)
  const nodes: (Node & { key: string })[] = [
    { key: 'A', x: 40, y: 180, v: m.A, label: 'Личность' },
    { key: 'B', x: 180, y: 40, v: m.B, label: 'Таланты' },
    { key: 'C', x: 320, y: 180, v: m.C, label: 'Материальная карма' },
    { key: 'D', x: 180, y: 320, v: m.D, label: 'Кармический хвост' },
    { key: 'F', x: 81, y: 81, v: m.F, label: 'Род отца (верх)' },
    { key: 'G', x: 279, y: 81, v: m.G, label: 'Род матери (верх)' },
    { key: 'H', x: 279, y: 279, v: m.H, label: 'Род отца (низ)' },
    { key: 'I', x: 81, y: 279, v: m.I, label: 'Род матери (низ)' },
    { key: 'A2', x: 84, y: 180, v: m.A2, label: 'Внутренняя точка личности', r: 13 },
    { key: 'A1', x: 122, y: 180, v: m.A1, label: 'Внутренняя точка личности', r: 13 },
    { key: 'B2', x: 180, y: 84, v: m.B2, label: 'Внутренняя точка талантов', r: 13 },
    { key: 'B1', x: 180, y: 122, v: m.B1, label: 'Внутренняя точка талантов', r: 13 },
    { key: 'C2', x: 276, y: 180, v: m.C2, label: 'Внутренняя точка материальной кармы', r: 13 },
    { key: 'C1', x: 238, y: 180, v: m.C1, label: 'Внутренняя точка материальной кармы', r: 13 },
    { key: 'D1', x: 180, y: 238, v: m.D1, label: 'Кармический хвост', r: 13 },
    { key: 'D2', x: 180, y: 276, v: m.D2, label: 'Кармический хвост', r: 13 },
    { key: 'E', x: 180, y: 180, v: m.E, label: 'Центр · зона комфорта', r: 22 },
  ]
  const picked = nodes.find((n) => n.key === pick) ?? nodes[nodes.length - 1]
  const arc = ARCANA[picked.v]
  const summary: [string, number][] = [
    ['Личное предназначение', m.personal],
    ['Родовое предназначение', m.social],
    ['Духовное предназначение', m.spiritual],
    ['Планетарное предназначение', m.planetary],
    ['Канал денег', m.money],
    ['Канал отношений', m.love],
  ]
  return (
    <>
      <div className="octa-wrap panel">
        <svg className="octa" viewBox="0 0 360 360" role="img" aria-label="Октограмма матрицы судьбы">
          <polygon points="180,40 320,180 180,320 40,180" className="octa-line" />
          <rect x="81" y="81" width="198" height="198" className="octa-line" />
          <line x1="40" y1="180" x2="320" y2="180" className="octa-line thin" />
          <line x1="180" y1="40" x2="180" y2="320" className="octa-line thin" />
          {nodes.map((n) => {
            const r = n.r ?? 19
            return (
              <g key={n.key} className={`octa-node${pick === n.key ? ' on' : ''}`} onClick={() => setPick(n.key)}>
                <circle cx={n.x} cy={n.y} r={r} />
                <text x={n.x} y={n.y} fontSize={r > 20 ? 20 : r < 15 ? 12 : 16}>
                  {n.v}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="panel pad">
        <div className="cap">
          {picked.key} · {picked.label}
        </div>
        <div className="rich-title">
          {picked.v} · {arc.name}
        </div>
        <p className="lead">В плюсе: {arc.plus}</p>
        <p className="lead">В минусе: {arc.minus}</p>
      </div>
      <p className="hint">Нажмите на точку диаграммы, чтобы увидеть её аркан.</p>
      <h3 className="section-title">Кармический хвост</h3>
      <div className="panel pad">
        <div className="line-row">
          <div className="ln">
            {m.tail.join(' – ')}
            <small>
              {m.tail.map((v) => ARCANA[v].name).join(' · ')}
            </small>
          </div>
        </div>
      </div>
      <h3 className="section-title">Предназначения и каналы</h3>
      <div className="panel pad">
        {summary.map(([label, v]) => (
          <div className="line-row" key={label}>
            <div className="ln">
              {label}
              <small>
                {ARCANA[v].name}. {ARCANA[v].plus}
              </small>
            </div>
            <div className="lv">{v}</div>
          </div>
        ))}
      </div>
    </>
  )
}

export function VedicScreen({ birth, name }: { birth: string; name: string }) {
  const d = parseDate(birth)
  const vn = vedicName(name)
  if (!d && vn == null) return <EmptyState title="Нет данных" text="Укажите дату рождения и имя в профиле." />
  const items: [string, number | null, string][] = [
    ['Психическое число', d ? vedicPsychic(d) : null, 'По дню рождения'],
    ['Число судьбы', d ? vedicDestiny(d) : null, 'По всей дате рождения'],
    ['Число имени', vn, 'По буквам имени'],
  ]
  return (
    <Deck>
      {items.map(([label, v, note]) => {
        const info = v != null ? VEDIC[v] : null
        return (
          <article className={`card${v != null ? ` tint-${v}` : ''}`} key={label}>
            <div className="hero">
              <div className="hero-n">{v ?? '—'}</div>
              <div>
                <div className="cap">{label}</div>
                <div className="title">{info ? info.planet : note}</div>
              </div>
            </div>
            {info && (
              <>
                <p className="lead">{info.text}</p>
                <div className="kv">
                  <span>Планета</span>
                  <b>{info.planet}</b>
                </div>
                <div className="kv">
                  <span>Цвета</span>
                  <b>{info.colors}</b>
                </div>
                <div className="kv">
                  <span>Камень</span>
                  <b>{info.stone}</b>
                </div>
                <div className="kv">
                  <span>День недели</span>
                  <b>{info.weekday}</b>
                </div>
              </>
            )}
          </article>
        )
      })}
    </Deck>
  )
}

const EVENT_KINDS: { id: EventKind; label: string; field: string; placeholder: string; date: boolean }[] = [
  { id: 'flat', label: 'Квартира', field: 'Номер квартиры или адрес', placeholder: 'Например: кв. 42 или Ленина 15', date: false },
  { id: 'car', label: 'Машина', field: 'Номер автомобиля', placeholder: 'Например: А123ВС 77', date: false },
  { id: 'phone', label: 'Телефон', field: 'Номер телефона', placeholder: '+7 916 123 45 67', date: false },
  { id: 'wedding', label: 'Свадьба', field: '', placeholder: '', date: true },
  { id: 'deal', label: 'Сделка', field: '', placeholder: '', date: true },
]

export function EventsScreen({ birth }: { birth: string }) {
  const [kind, setKind] = useState<EventKind>('flat')
  const [text, setText] = useState('')
  const [date, setDate] = useState(todayISO())
  const k = EVENT_KINDS.find((x) => x.id === kind)!
  const b = parseDate(birth)
  const lp = b ? lifePathNumber(b) : null
  const ev = k.date ? null : eventValue(kind, text)
  const ed = k.date ? parseDate(date) : null
  const f = b && ed ? forecast(b, ed) : null
  const u = ed ? universal(ed) : null
  const fitNumber = ev != null && lp != null ? pairScore(lp, ev) : null
  const fitDate = f && lp != null ? pairScore(lp, f.personalDay) : null
  return (
    <>
      <div className="slots">
        {EVENT_KINDS.map((x) => (
          <button key={x.id} type="button" className={kind === x.id ? 'chip on' : 'chip'} onClick={() => setKind(x.id)}>
            {x.label}
          </button>
        ))}
      </div>
      {!k.date ? (
        <div className="panel">
          <NameField label={k.field} value={text} onChange={setText} placeholder={k.placeholder} />
        </div>
      ) : (
        <div className="panel">
          <DateField label={`Дата: ${k.label.toLowerCase()}`} value={date} onChange={setDate} />
        </div>
      )}
      {!b && <EmptyState title="Нет даты рождения" text="Укажите дату рождения в профиле, чтобы сравнить событие с вами." />}
      {b && !k.date && ev != null && lp != null && fitNumber != null && (
        <article className={`card tint-${ev}`}>
          <div className="hero">
            <div className="hero-n">{ev}</div>
            <div>
              <div className="cap">Число: {k.label.toLowerCase()}</div>
              <div className="title">{fitLabel(fitNumber)}</div>
            </div>
          </div>
          <p className="lead">
            Совпадение с вашим жизненным путём {lp}: {fitNumber}%.
          </p>
        </article>
      )}
      {b && k.date && f && u && lp != null && fitDate != null && (
        <>
          <article className={`card tint-${f.personalDay}`}>
            <div className="hero">
              <div className="hero-n">{fitDate}</div>
              <div>
                <div className="cap">Подходит ли дата · %</div>
                <div className="title">{fitLabel(fitDate)}</div>
              </div>
            </div>
            <p className="lead">
              Личный день на {formatDate(ed!)} — {f.personalDay}: {PERSONAL_DAY[f.personalDay].lead} Сравнение с жизненным путём {lp}.
            </p>
          </article>
          <div className="panel pad">
            <div className="line-row">
              <div className="ln">
                Личный год
                <small>{PERSONAL_YEAR[f.personalYear].title}</small>
              </div>
              <div className="lv">{f.personalYear}</div>
            </div>
            <div className="line-row">
              <div className="ln">
                Личный месяц
                <small>{PERSONAL_MONTH[f.personalMonth].title}</small>
              </div>
              <div className="lv">{f.personalMonth}</div>
            </div>
            <div className="line-row">
              <div className="ln">
                Универсальный день
                <small>{UNIVERSAL_TEXT[u.day]}</small>
              </div>
              <div className="lv">{u.day}</div>
            </div>
          </div>
        </>
      )}
    </>
  )
}

export function CompatDeep({ a, b }: { a: Profile; b: Profile }) {
  const [mode, setMode] = useState<CompatMode>('love')
  const da = parseDate(a.birth)
  const db = parseDate(b.birth)
  const na = nameNumbers(a.name)
  const nb = nameNumbers(b.name)
  if (!da || !db || !na || !nb) return null
  const life = pairScore(lifePathNumber(da), lifePathNumber(db))
  const destiny = pairScore(na.destiny, nb.destiny)
  const soul = pairScore(na.soul, nb.soul)
  const personality = pairScore(na.personality, nb.personality)
  const mx = matrixSimilarity(da, db)
  const ar = arcanaSimilarity(da, db)
  const w = MODE_WEIGHTS[mode]
  const total = Math.round(
    life * w.life + destiny * w.destiny + soul * w.soul + personality * w.personality + mx.score * w.matrix + ar.score * w.arcana,
  )
  return (
    <>
      <h3 className="section-title">Углублённая совместимость</h3>
      <div className="slots">
        {(Object.keys(MODE_WEIGHTS) as CompatMode[]).map((id) => (
          <button key={id} type="button" className={mode === id ? 'chip on' : 'chip'} onClick={() => setMode(id)}>
            {MODE_WEIGHTS[id].label}
          </button>
        ))}
      </div>
      <article className="card">
        <div className="hero">
          <div className="hero-n">{total}</div>
          <div>
            <div className="cap">{w.label} совместимость · %</div>
            <div className="title">{fitLabel(total)}</div>
          </div>
        </div>
        <p className="lead">
          Учитывает числа, сходство психоматриц ({mx.score}%) и арканов матрицы судьбы ({ar.score}%). Веса зависят от режима.
        </p>
      </article>
      <div className="panel pad">
        <div className="line-row">
          <div className="ln">
            По матрицам Пифагора
            <small>Чем ближе количество цифр в ячейках, тем выше сходство.</small>
          </div>
          <div className="lv">{mx.score}%</div>
        </div>
        {ar.rows.map((r) => (
          <div className="line-row" key={r.label}>
            <div className="ln">
              Арканы · {r.label}
              <small>
                {r.a} {ARCANA[r.a].name} и {r.b} {ARCANA[r.b].name}
              </small>
            </div>
            <div className="lv">{r.score}%</div>
          </div>
        ))}
      </div>
    </>
  )
}

export function ChildScreen({ birth }: { birth: string }) {
  const [gender, setGender] = useState<'m' | 'f'>('f')
  const [surname, setSurname] = useState('')
  const [childDate, setChildDate] = useState(birth)
  const d = parseDate(childDate)
  if (!d) return <EmptyState title="Нет даты рождения" text="Укажите дату рождения ребёнка в профиле или выберите профиль ребёнка." />
  const lp = lifePathNumber(d)
  const list = gender === 'm' ? MALE_NAMES : FEMALE_NAMES
  const ranked = list
    .map((n) => {
      const full = surname.trim() ? `${n} ${surname.trim()}` : n
      const nn = nameNumbers(full)!
      const score = Math.round(pairScore(lp, nn.destiny) * 0.6 + pairScore(lp, nn.soul) * 0.4)
      return { n, destiny: nn.destiny, score }
    })
    .sort((x, y) => y.score - x.score || x.n.localeCompare(y.n, 'ru'))
  const top = ranked.slice(0, 20)
  return (
    <>
      <div className="slots">
        <button type="button" className={gender === 'f' ? 'chip on' : 'chip'} onClick={() => setGender('f')}>
          Девочка
        </button>
        <button type="button" className={gender === 'm' ? 'chip on' : 'chip'} onClick={() => setGender('m')}>
          Мальчик
        </button>
      </div>
      <div className="panel">
        <DateField label="Дата рождения ребёнка" value={childDate} onChange={setChildDate} mode="birth" />
        <NameField label="Фамилия (необязательно)" value={surname} onChange={setSurname} placeholder="Например: Смирнова" />
      </div>
      {!d ? (
        <EmptyState title="Нет даты рождения" text="Укажите дату рождения ребёнка, чтобы подобрать имя." />
      ) : (
      <>
      <p className="hint">
        Дата рождения {formatDate(d)}, жизненный путь {lp}. Имена отсортированы по гармонии числа имени с этой датой.
      </p>
      <div className="panel pad">
        {top.map((r, i) => (
          <div className="line-row" key={r.n}>
            <div className="ln">
              {i + 1}. {r.n}
              <small>Число имени {r.destiny}</small>
            </div>
            <div className="lv">{r.score}%</div>
          </div>
        ))}
      </div>
      </>
      )}
    </>
  )
}

export function NotifyScreen({ birth }: { birth: string }) {
  const [s, setS] = useState<NotifySettings>(() => loadNotify())
  const [msg, setMsg] = useState('')
  const today = parseDate(todayISO())!
  const preview = dayForecastText(birth, today)
  const update = async (next: NotifySettings) => {
    setS(next)
    setMsg(await applyNotify(next, birth))
  }
  useEffect(() => {
    if (s.enabled) applyNotify(s, birth)
  }, [birth])
  return (
    <>
      <div className="panel pad">
        <div className="toggle-row">
          <div>
            <div className="rich-title">Ежедневный прогноз</div>
            <div className="cap">Уведомление с личным днём</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={s.enabled}
            className={s.enabled ? 'switch on' : 'switch'}
            onClick={() => update({ ...s, enabled: !s.enabled })}
          >
            <i />
          </button>
        </div>
        <div className="toggle-row">
          <label htmlFor="notify-time" className="rich-title">
            Время
          </label>
          <input
            id="notify-time"
            className="time-input"
            type="time"
            value={s.time}
            onChange={(e) => update({ ...s, time: e.target.value || '09:00' })}
          />
        </div>
        {msg && <p className="lead">{msg}</p>}
      </div>
      <h3 className="section-title">Так будет выглядеть уведомление сегодня</h3>
      <div className="panel pad notif-preview">
        <div className="cap">Нумероскоп</div>
        <div className="rich-title">{preview.title}</div>
        <p className="lead">{preview.body}</p>
      </div>
    </>
  )
}
