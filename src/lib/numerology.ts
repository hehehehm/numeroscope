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
  letters: NameLetter[]
}

export function nameNumbers(name: string): NameNumbers | null {
  const letters = analyzeName(name)
  if (letters.length === 0) return null
  const sum = (kind?: LetterKind) =>
    letters.filter((l) => !kind || l.kind === kind).reduce((a, l) => a + l.value, 0)
  return {
    destiny: reduceNumber(sum()),
    soul: reduceNumber(sum('vowel')),
    personality: reduceNumber(sum('consonant')),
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
  level: CompatLevel
}

export function compatibility(aLife: number, aDestiny: number, bLife: number, bDestiny: number): CompatibilityResult {
  const lifePath = pairScore(aLife, bLife)
  const destiny = pairScore(aDestiny, bDestiny)
  let total = Math.round(lifePath * 0.6 + destiny * 0.4)
  if (aLife === bLife) total = Math.min(99, total + 3)
  if ((aLife === 11 || aLife === 22 || aLife === 33) && aLife === bLife) total = Math.min(99, total + 2)
  const level: CompatLevel = total >= 85 ? 'ideal' : total >= 75 ? 'good' : total >= 62 ? 'medium' : 'hard'
  return { total, lifePath, destiny, level }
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
