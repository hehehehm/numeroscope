import {
  analyzeName,
  baseNumber,
  digitSum,
  forecast,
  lifePathNumber,
  nameNumbers,
  pairScore,
  psychoMatrix,
  reduceNumber,
  type BirthDate,
} from './numerology'

export function reduce22(n: number): number {
  let v = Math.abs(n)
  while (v > 22) v = digitSum(v)
  return v
}

export function letterSpectrum(name: string): number[] {
  const counts = Array.from({ length: 9 }, () => 0)
  for (const l of analyzeName(name)) {
    if (l.value >= 1 && l.value <= 9) counts[l.value - 1]++
  }
  return counts
}

export function karmicLessons(name: string): number[] {
  const s = letterSpectrum(name)
  return s.map((c, i) => (c === 0 ? i + 1 : 0)).filter(Boolean)
}

export function hiddenPassion(name: string): { numbers: number[]; count: number } {
  const s = letterSpectrum(name)
  const max = Math.max(...s)
  if (max === 0) return { numbers: [], count: 0 }
  return { numbers: s.map((c, i) => (c === max ? i + 1 : 0)).filter(Boolean), count: max }
}

export function initialsOf(name: string): string[] {
  return name
    .split(/[^\p{L}]+/u)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
}

export function balanceNumber(name: string): number | null {
  const ini = initialsOf(name)
  if (ini.length === 0) return null
  const sum = ini.reduce((a, ch) => {
    const l = analyzeName(ch)
    return a + (l[0]?.value ?? 0)
  }, 0)
  if (sum === 0) return null
  return reduceNumber(sum, false)
}

export function realizationNumber(d: BirthDate, name: string): number | null {
  const nn = nameNumbers(name)
  if (!nn) return null
  return reduceNumber(lifePathNumber(d) + nn.destiny)
}

export interface LifeCycle3 {
  index: 1 | 2 | 3
  value: number
  fromAge: number
  toAge: number | null
}

export function threeLifeCycles(d: BirthDate): LifeCycle3[] {
  const first = 36 - baseNumber(lifePathNumber(d))
  return [
    { index: 1, value: reduceNumber(d.month), fromAge: 0, toAge: first },
    { index: 2, value: reduceNumber(d.day), fromAge: first, toAge: first + 27 },
    { index: 3, value: reduceNumber(d.year), fromAge: first + 27, toAge: null },
  ]
}

export interface CycleYear {
  year: number
  personalYear: number
  current: boolean
}

export function nineYearCycle(birth: BirthDate, year: number): CycleYear[] {
  const py = forecast(birth, { day: birth.day, month: birth.month, year }).personalYear
  const start = year - (baseNumber(py) - 1)
  return Array.from({ length: 9 }, (_, i) => {
    const y = start + i
    return { year: y, personalYear: forecast(birth, { day: 1, month: 1, year: y }).personalYear, current: y === year }
  })
}

export interface Universal {
  year: number
  month: number
  day: number
}

export function universal(t: BirthDate): Universal {
  const year = reduceNumber(digitSum(t.year))
  const month = reduceNumber(year + reduceNumber(t.month))
  const day = reduceNumber(month + reduceNumber(t.day))
  return { year, month, day }
}

export interface DestinyMatrix {
  A: number
  B: number
  C: number
  D: number
  E: number
  F: number
  G: number
  H: number
  I: number
  J: number
  A1: number
  A2: number
  B1: number
  B2: number
  C1: number
  C2: number
  D1: number
  D2: number
  tail: [number, number, number]
  balance: number
  money: number
  love: number
  sky: number
  earth: number
  personal: number
  father: number
  mother: number
  social: number
  spiritual: number
  planetary: number
}

export function destinyMatrix(d: BirthDate): DestinyMatrix {
  const r = reduce22
  const A = r(d.day)
  const B = r(d.month)
  const C = r(digitSum(d.year))
  const D = r(A + B + C)
  const E = r(A + B + C + D)
  const F = r(A + B)
  const G = r(B + C)
  const H = r(C + D)
  const I = r(D + A)
  const J = r(F + G + H + I)
  const A1 = r(A + E)
  const B1 = r(B + E)
  const C1 = r(C + E)
  const D1 = r(D + E)
  const balance = r(C1 + D1)
  const sky = r(B + D)
  const earth = r(A + C)
  const personal = r(sky + earth)
  const father = r(F + H)
  const mother = r(G + I)
  const social = r(father + mother)
  const spiritual = r(personal + social)
  return {
    A,
    B,
    C,
    D,
    E,
    F,
    G,
    H,
    I,
    J,
    A1,
    A2: r(A + A1),
    B1,
    B2: r(B + B1),
    C1,
    C2: r(C + C1),
    D1,
    D2: r(D + D1),
    tail: [D1, r(D + D1), D],
    balance,
    money: r(C1 + balance),
    love: r(D1 + balance),
    sky,
    earth,
    personal,
    father,
    mother,
    social,
    spiritual,
    planetary: r(social + spiritual),
  }
}

export function arcanaOfNumber(n: number): number {
  return reduce22(n)
}

export function vedicPsychic(d: BirthDate): number {
  return reduceNumber(d.day, false)
}

export function vedicDestiny(d: BirthDate): number {
  const digits = `${String(d.day).padStart(2, '0')}${String(d.month).padStart(2, '0')}${d.year}`.split('').map(Number)
  return reduceNumber(digits.reduce((a, b) => a + b, 0), false)
}

export function vedicName(name: string): number | null {
  const nn = nameNumbers(name)
  return nn ? reduceNumber(nn.destiny, false) : null
}

export type CompatMode = 'love' | 'business' | 'friend'

export const MODE_WEIGHTS: Record<CompatMode, { label: string; life: number; destiny: number; soul: number; personality: number; matrix: number; arcana: number }> = {
  love: { label: 'Любовная', life: 0.2, destiny: 0.1, soul: 0.3, personality: 0.1, matrix: 0.15, arcana: 0.15 },
  business: { label: 'Деловая', life: 0.25, destiny: 0.3, soul: 0.05, personality: 0.15, matrix: 0.15, arcana: 0.1 },
  friend: { label: 'Дружеская', life: 0.2, destiny: 0.15, soul: 0.15, personality: 0.25, matrix: 0.15, arcana: 0.1 },
}

export function matrixSimilarity(a: BirthDate, b: BirthDate): { score: number; rows: { digit: number; a: number; b: number }[] } {
  const ma = psychoMatrix(a).cells
  const mb = psychoMatrix(b).cells
  const rows = ma.map((v, i) => ({ digit: i + 1, a: v, b: mb[i] }))
  const diff = rows.reduce((s, r) => s + Math.abs(r.a - r.b), 0)
  const total = rows.reduce((s, r) => s + r.a + r.b, 0) || 1
  return { score: Math.round(100 * (1 - diff / total)), rows }
}

export function arcanaSimilarity(a: BirthDate, b: BirthDate): { score: number; rows: { label: string; a: number; b: number; score: number }[] } {
  const ma = destinyMatrix(a)
  const mb = destinyMatrix(b)
  const picks: [string, keyof DestinyMatrix][] = [
    ['Личность', 'A'],
    ['Центр', 'E'],
    ['Личное предназначение', 'personal'],
    ['Отношения', 'love'],
    ['Деньги', 'money'],
  ]
  const rows = picks.map(([label, k]) => {
    const va = ma[k] as number
    const vb = mb[k] as number
    return { label, a: va, b: vb, score: pairScore(va, vb) }
  })
  return { score: Math.round(rows.reduce((s, r) => s + r.score, 0) / rows.length), rows }
}

export type EventKind = 'flat' | 'car' | 'phone' | 'wedding' | 'deal'

export function eventValue(kind: EventKind, text: string): number | null {
  if (kind === 'car') {
    let sum = 0
    let any = false
    for (const ch of text.toUpperCase()) {
      if (ch >= '0' && ch <= '9') {
        sum += Number(ch)
        any = true
      } else {
        const l = analyzeName(ch)
        if (l.length) {
          sum += l[0].value
          any = true
        }
      }
    }
    return any && sum > 0 ? reduceNumber(sum) : null
  }
  const digits = text.replace(/\D/g, '')
  if (!digits) return null
  const sum = digits.split('').reduce((a, ch) => a + Number(ch), 0)
  return sum > 0 ? reduceNumber(sum) : null
}

export function fitLabel(score: number): string {
  if (score >= 85) return 'Отлично подходит'
  if (score >= 75) return 'Хорошо подходит'
  if (score >= 62) return 'Нейтрально'
  return 'Требует внимания'
}
