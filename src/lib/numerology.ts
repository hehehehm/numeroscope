export interface BirthDate {
  day: number
  month: number
  year: number
}

export function digitSum(n: number): number {
  return Math.abs(n)
    .toString()
    .split('')
    .reduce((a, d) => a + Number(d), 0)
}

export function reduceNumber(n: number, keepMasters = true): number {
  let v = Math.abs(n)
  while (v > 9) {
    if (keepMasters && (v === 11 || v === 22 || v === 33)) return v
    v = digitSum(v)
  }
  return v
}

export function parseDate(value: string): BirthDate | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  const d = new Date(year, month - 1, day)
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return null
  return { day, month, year }
}

export function formatDate(d: BirthDate): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.day)}.${p(d.month)}.${d.year}`
}

export function lifePathNumber(d: BirthDate): number {
  return reduceNumber(reduceNumber(d.day) + reduceNumber(d.month) + reduceNumber(d.year))
}

export function birthdayNumber(d: BirthDate): number {
  return reduceNumber(d.day)
}

const LATIN: Record<string, number> = {
  a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8, i: 9,
  j: 1, k: 2, l: 3, m: 4, n: 5, o: 6, p: 7, q: 8, r: 9,
  s: 1, t: 2, u: 3, v: 4, w: 5, x: 6, y: 7, z: 8,
}

const CYRILLIC: Record<string, number> = {
  а: 1, б: 2, в: 3, г: 4, д: 5, е: 6, ё: 7, ж: 8, з: 9,
  и: 1, й: 2, к: 3, л: 4, м: 5, н: 6, о: 7, п: 8, р: 9,
  с: 1, т: 2, у: 3, ф: 4, х: 5, ц: 6, ч: 7, ш: 8, щ: 9,
  ъ: 1, ы: 2, ь: 3, э: 4, ю: 5, я: 6,
}

const VOWELS_LATIN = new Set(['a', 'e', 'i', 'o', 'u'])
const VOWELS_CYRILLIC = new Set(['а', 'е', 'ё', 'и', 'о', 'у', 'ы', 'э', 'ю', 'я'])

type LetterKind = 'vowel' | 'consonant'

export interface NameLetter {
  char: string
  value: number
  kind: LetterKind
}

function isVowel(ch: string, prev: string | undefined, next: string | undefined): boolean {
  if (VOWELS_LATIN.has(ch) || VOWELS_CYRILLIC.has(ch)) return true
  if (ch === 'y') {
    if (prev === undefined) return next !== undefined && VOWELS_LATIN.has(next) ? false : true
    return !VOWELS_LATIN.has(prev)
  }
  return false
}

export function analyzeName(name: string): NameLetter[] {
  const chars = name.toLowerCase().split('')
  const letters: { ch: string; word: number }[] = []
  let word = 0
  let inWord = false
  for (const ch of chars) {
    if (LATIN[ch] !== undefined || CYRILLIC[ch] !== undefined) {
      letters.push({ ch, word })
      inWord = true
    } else if (inWord) {
      word++
      inWord = false
    }
  }
  return letters.map((item, i) => {
    const prev = i > 0 && letters[i - 1].word === item.word ? letters[i - 1].ch : undefined
    const next = i < letters.length - 1 && letters[i + 1].word === item.word ? letters[i + 1].ch : undefined
    const value = LATIN[item.ch] ?? CYRILLIC[item.ch]
    return {
      char: item.ch.toUpperCase(),
      value,
      kind: isVowel(item.ch, prev, next) ? 'vowel' : 'consonant',
    }
  })
}

export interface NameNumbers {
  destiny: number
  soul: number
  personality: number
  rawDestiny: number
  rawSoul: number
  rawPersonality: number
  letters: NameLetter[]
}

export function nameNumbers(name: string): NameNumbers | null {
  const letters = analyzeName(name)
  if (letters.length === 0) return null
  const sum = (kind?: LetterKind) =>
    letters.filter((l) => !kind || l.kind === kind).reduce((a, l) => a + l.value, 0)
  const rawDestiny = sum()
  const rawSoul = sum('vowel')
  const rawPersonality = sum('consonant')
  return {
    destiny: reduceNumber(rawDestiny),
    soul: reduceNumber(rawSoul),
    personality: reduceNumber(rawPersonality),
    rawDestiny,
    rawSoul,
    rawPersonality,
    letters,
  }
}

export function baseNumber(n: number): number {
  return n > 9 ? digitSum(n) : n
}

const COMPAT: number[][] = [
  [80, 65, 85, 50, 90, 55, 70, 75, 80],
  [65, 85, 70, 85, 55, 90, 75, 65, 85],
  [85, 70, 85, 60, 85, 75, 65, 60, 90],
  [50, 85, 60, 80, 50, 85, 70, 85, 60],
  [90, 55, 85, 50, 80, 60, 80, 70, 75],
  [55, 90, 75, 85, 60, 85, 65, 75, 85],
  [70, 75, 65, 70, 80, 65, 85, 60, 80],
  [75, 65, 60, 85, 70, 75, 60, 80, 70],
  [80, 85, 90, 60, 75, 85, 80, 70, 90],
]

export function pairScore(a: number, b: number): number {
  return COMPAT[baseNumber(a) - 1][baseNumber(b) - 1]
}

export type CompatLevel = 'ideal' | 'good' | 'medium' | 'hard'

export interface CompatibilityResult {
  total: number
  lifePath: number
  destiny: number
  soul: number
  personality: number
  level: CompatLevel
}

export function compatibility(
  aLife: number,
  aDestiny: number,
  bLife: number,
  bDestiny: number,
  aSoul: number,
  bSoul: number,
  aPersonality: number,
  bPersonality: number,
): CompatibilityResult {
  const lifePath = pairScore(aLife, bLife)
  const destiny = pairScore(aDestiny, bDestiny)
  const soul = pairScore(aSoul, bSoul)
  const personality = pairScore(aPersonality, bPersonality)
  let total = Math.round(lifePath * 0.4 + destiny * 0.25 + soul * 0.2 + personality * 0.15)
  if (aLife === bLife) total = Math.min(99, total + 3)
  if ((aLife === 11 || aLife === 22 || aLife === 33) && aLife === bLife) total = Math.min(99, total + 2)
  const level: CompatLevel = total >= 85 ? 'ideal' : total >= 75 ? 'good' : total >= 62 ? 'medium' : 'hard'
  return { total, lifePath, destiny, soul, personality, level }
}

export interface WorkingNumbers {
  first: number
  second: number
  third: number
  fourth: number
}

export interface PsychoMatrix {
  cells: number[]
  working: WorkingNumbers
  lines: {
    rowPurpose: number
    rowFamily: number
    rowStability: number
    colSelfEsteem: number
    colWealth: number
    colTalent: number
    diagSpiritual: number
    diagTemperament: number
  }
}

export function psychoMatrix(d: BirthDate): PsychoMatrix {
  const dateDigits = `${String(d.day).padStart(2, '0')}${String(d.month).padStart(2, '0')}${d.year}`
    .split('')
    .map(Number)
  const first = dateDigits.reduce((a, b) => a + b, 0)
  const second = digitSum(first)
  const firstDayDigit = d.day >= 10 ? Math.floor(d.day / 10) : d.day
  const third = Math.abs(first - 2 * firstDayDigit)
  const fourth = digitSum(third)
  const extra = [first, second, third, fourth].flatMap((n) => String(n).split('').map(Number))
  const all = [...dateDigits, ...extra]
  const cells = Array.from({ length: 9 }, (_, i) => all.filter((x) => x === i + 1).length)
  const c = (n: number) => cells[n - 1]
  return {
    cells,
    working: { first, second, third, fourth },
    lines: {
      rowPurpose: c(1) + c(4) + c(7),
      rowFamily: c(2) + c(5) + c(8),
      rowStability: c(3) + c(6) + c(9),
      colSelfEsteem: c(1) + c(2) + c(3),
      colWealth: c(4) + c(5) + c(6),
      colTalent: c(7) + c(8) + c(9),
      diagSpiritual: c(1) + c(5) + c(9),
      diagTemperament: c(3) + c(5) + c(7),
    },
  }
}

export interface Forecast {
  personalYear: number
  personalMonth: number
  personalDay: number
}

export function forecast(birth: BirthDate, target: BirthDate): Forecast {
  const personalYear = reduceNumber(
    reduceNumber(birth.day) + reduceNumber(birth.month) + reduceNumber(target.year),
  )
  const personalMonth = reduceNumber(personalYear + reduceNumber(target.month))
  const personalDay = reduceNumber(personalMonth + reduceNumber(target.day))
  return { personalYear, personalMonth, personalDay }
}

export function addDays(d: BirthDate, n: number): BirthDate {
  const dt = new Date(d.year, d.month - 1, d.day + n)
  return { day: dt.getDate(), month: dt.getMonth() + 1, year: dt.getFullYear() }
}

export function weekday(d: BirthDate): number {
  return new Date(d.year, d.month - 1, d.day).getDay()
}

export function startOfWeek(d: BirthDate): BirthDate {
  const wd = weekday(d)
  const offset = wd === 0 ? -6 : 1 - wd
  return addDays(d, offset)
}

export function clampDay(year: number, month: number, day: number): BirthDate {
  const last = new Date(year, month, 0).getDate()
  return { year, month, day: Math.min(day, last) }
}

export const WEEKDAYS_RU = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']
export const MONTHS_RU = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

export const KARMIC_CODES = [13, 14, 16, 19] as const
export type KarmicCode = (typeof KARMIC_CODES)[number]

export type KarmicSource = 'day' | 'lifePath' | 'destiny' | 'soul' | 'personality'

export interface KarmicDebt {
  code: KarmicCode
  source: KarmicSource
}

function isKarmic(n: number): n is KarmicCode {
  return n === 13 || n === 14 || n === 16 || n === 19
}

function reductionSteps(n: number): number[] {
  const steps = [Math.abs(n)]
  let v = Math.abs(n)
  while (v > 9) {
    if (v === 11 || v === 22 || v === 33) break
    v = digitSum(v)
    steps.push(v)
  }
  return steps
}

function firstKarmic(n: number): KarmicCode | null {
  for (const s of reductionSteps(n)) {
    if (isKarmic(s)) return s
  }
  return null
}

export function dateDigitSum(d: BirthDate): number {
  return `${String(d.day).padStart(2, '0')}${String(d.month).padStart(2, '0')}${d.year}`
    .split('')
    .reduce((a, ch) => a + Number(ch), 0)
}

export function karmicDebts(d: BirthDate, name = ''): KarmicDebt[] {
  const found: KarmicDebt[] = []
  const add = (code: KarmicCode | null, source: KarmicSource) => {
    if (code && !found.some((x) => x.code === code && x.source === source)) {
      found.push({ code, source })
    }
  }
  add(isKarmic(d.day) ? d.day : firstKarmic(d.day), 'day')
  const lpParts = reduceNumber(d.day, false) + reduceNumber(d.month, false) + reduceNumber(d.year, false)
  add(firstKarmic(dateDigitSum(d)), 'lifePath')
  add(firstKarmic(lpParts), 'lifePath')
  const nn = name ? nameNumbers(name) : null
  if (nn) {
    add(firstKarmic(nn.rawDestiny), 'destiny')
    add(firstKarmic(nn.rawSoul), 'soul')
    add(firstKarmic(nn.rawPersonality), 'personality')
  }
  return found
}

export function maturityNumber(d: BirthDate, name: string): number | null {
  const nn = nameNumbers(name)
  if (!nn) return null
  return reduceNumber(lifePathNumber(d) + nn.destiny)
}

export interface CyclePeriod {
  index: 1 | 2 | 3 | 4
  pinnacle: number
  challenge: number
  fromAge: number
  toAge: number | null
}

export interface LifeCycles {
  periods: CyclePeriod[]
  firstLength: number
}

export function lifeCycles(d: BirthDate): LifeCycles {
  const m = reduceNumber(d.month)
  const day = reduceNumber(d.day)
  const y = reduceNumber(d.year)
  const p1 = reduceNumber(m + day)
  const p2 = reduceNumber(day + y)
  const p3 = reduceNumber(p1 + p2)
  const p4 = reduceNumber(m + y)
  const c1 = Math.abs(m - day)
  const c2 = Math.abs(day - y)
  const c3 = Math.abs(c1 - c2)
  const c4 = Math.abs(m - y)
  const firstLength = 36 - baseNumber(lifePathNumber(d))
  const a2 = firstLength + 9
  const a3 = firstLength + 18
  const periods: CyclePeriod[] = [
    { index: 1, pinnacle: p1, challenge: c1, fromAge: 0, toAge: firstLength },
    { index: 2, pinnacle: p2, challenge: c2, fromAge: firstLength, toAge: a2 },
    { index: 3, pinnacle: p3, challenge: c3, fromAge: a2, toAge: a3 },
    { index: 4, pinnacle: p4, challenge: c4, fromAge: a3, toAge: null },
  ]
  return { periods, firstLength }
}

export function ageOn(birth: BirthDate, today: BirthDate): number {
  let age = today.year - birth.year
  if (today.month < birth.month || (today.month === birth.month && today.day < birth.day)) age -= 1
  return Math.max(0, age)
}

export function currentPeriodIndex(cycles: LifeCycles, age: number): 1 | 2 | 3 | 4 {
  for (const p of cycles.periods) {
    if (p.toAge === null || age < p.toAge) return p.index
  }
  return 4
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate()
}

export function expressionUnits(text: string): { char: string; value: number }[] {
  const units: { char: string; value: number }[] = []
  for (const ch of text.toLowerCase()) {
    if (ch >= '0' && ch <= '9') units.push({ char: ch, value: Number(ch) })
    else if (LATIN[ch] !== undefined || CYRILLIC[ch] !== undefined) {
      units.push({ char: ch.toUpperCase(), value: LATIN[ch] ?? CYRILLIC[ch] })
    }
  }
  return units
}

export function expressionNumber(text: string): number | null {
  const units = expressionUnits(text)
  if (units.length === 0) return null
  const sum = units.reduce((a, u) => a + u.value, 0)
  if (sum === 0) return null
  return reduceNumber(sum)
}

export type DayGoal = 'money' | 'love' | 'start' | 'rest'

export const DAY_GOALS: Record<DayGoal, { label: string; numbers: number[]; hint: string }> = {
  money: { label: 'Деньги', numbers: [4, 8, 22], hint: 'Личный день 4, 8 или 22' },
  love: { label: 'Любовь', numbers: [2, 6, 11], hint: 'Личный день 2, 6 или 11' },
  start: { label: 'Старт', numbers: [1, 5], hint: 'Личный день 1 или 5' },
  rest: { label: 'Отдых', numbers: [3, 7, 9, 33], hint: 'Личный день 3, 7, 9 или 33' },
}

export interface CalendarDay {
  date: BirthDate
  personalDay: number
  favorable: boolean
}

export function monthCalendar(birth: BirthDate, year: number, month: number, goal: DayGoal): CalendarDay[] {
  const want = DAY_GOALS[goal].numbers
  const last = daysInMonth(year, month)
  const days: CalendarDay[] = []
  for (let day = 1; day <= last; day++) {
    const date = { year, month, day }
    const personalDay = forecast(birth, date).personalDay
    days.push({ date, personalDay, favorable: want.includes(personalDay) })
  }
  return days
}

export function mondayOffset(d: BirthDate): number {
  return (weekday(d) + 6) % 7
}

export const WEEKDAYS_MON = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс']
export const MONTHS_FULL_RU = [
  'январь',
  'февраль',
  'март',
  'апрель',
  'май',
  'июнь',
  'июль',
  'август',
  'сентябрь',
  'октябрь',
  'ноябрь',
  'декабрь',
]
