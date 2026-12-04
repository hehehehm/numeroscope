export interface PortraitExport {
  name: string
  date: string
  lifePath: number | null
  lifeTitle: string
  birthday: number | null
  birthdayTitle: string
  destiny: number | null
  destinyTitle: string
  soul: number | null
  soulTitle: string
  personality: number | null
  personalityTitle: string
  maturity: number | null
  maturityTitle: string
  karmic: string[]
  periods: { label: string; pinnacle: number; challenge: number; current: boolean }[]
  todayLabel: string
  todayDay: number | null
  todayTitle: string
  yearLabel: string
}

export interface ExportTheme {
  bg: string
  panel: string
  line: string
  ink: string
  muted: string
  faint: string
  onTint: string
  tints: Record<number, string>
}

const DARK_TINTS: Record<number, string> = {
  1: '#5c3d36',
  2: '#3a4a5c',
  3: '#5c4e32',
  4: '#3b4a3a',
  5: '#5c4334',
  6: '#5a3a44',
  7: '#433a55',
  8: '#2f4a48',
  9: '#4a3038',
  11: '#343a58',
  22: '#3a4550',
  33: '#4a3a52',
}

const LIGHT_TINTS: Record<number, string> = {
  1: '#e8d2c8',
  2: '#d4dce6',
  3: '#e8dfc8',
  4: '#d5e0d4',
  5: '#e8d5c4',
  6: '#e8d4da',
  7: '#ddd6e8',
  8: '#d0e0dc',
  9: '#e6d0d6',
  11: '#d4d8e8',
  22: '#d5dce2',
  33: '#e0d6e8',
}

export function readTheme(): ExportTheme {
  const s = getComputedStyle(document.documentElement)
  const v = (n: string, fb: string) => s.getPropertyValue(n).trim() || fb
  const light = document.documentElement.dataset.theme === 'light'
  return {
    bg: v('--bg', light ? '#f6f3ec' : '#12110f'),
    panel: v('--panel', light ? '#ffffff' : '#1c1b18'),
    line: v('--line', light ? '#ddd8ce' : '#2e2c28'),
    ink: v('--ink', light ? '#161513' : '#f3f0e8'),
    muted: v('--muted', light ? '#6f6b64' : '#8e8a82'),
    faint: v('--faint', light ? '#8a857c' : '#6a6660'),
    onTint: v('--on-tint', light ? '#1a1916' : '#f6f1e8'),
    tints: light ? LIGHT_TINTS : DARK_TINTS,
  }
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2)
  g.beginPath()
  g.moveTo(x + rad, y)
  g.arcTo(x + w, y, x + w, y + h, rad)
  g.arcTo(x + w, y + h, x, y + h, rad)
  g.arcTo(x, y + h, x, y, rad)
  g.arcTo(x, y, x + w, y, rad)
  g.closePath()
}

export function renderPortraitPng(data: PortraitExport, theme: ExportTheme): Promise<Blob> {
  const W = 780
  const pad = 40
  const items: { n: number | null; label: string; title: string; extra?: string }[] = []
  if (data.lifePath != null) items.push({ n: data.lifePath, label: 'Путь', title: data.lifeTitle })
  if (data.birthday != null) items.push({ n: data.birthday, label: 'День', title: data.birthdayTitle })
  if (data.destiny != null) items.push({ n: data.destiny, label: 'Судьба', title: data.destinyTitle })
  if (data.soul != null) items.push({ n: data.soul, label: 'Душа', title: data.soulTitle })
  if (data.personality != null) items.push({ n: data.personality, label: 'Личность', title: data.personalityTitle })
  if (data.maturity != null) items.push({ n: data.maturity, label: 'Зрелость', title: data.maturityTitle })
  if (data.todayDay != null) items.push({ n: data.todayDay, label: data.todayLabel, title: data.todayTitle, extra: data.yearLabel })
  const H = 200 + items.length * 148 + data.karmic.length * 28 + data.periods.length * 36 + 80
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  g.fillStyle = theme.bg
  g.fillRect(0, 0, W, H)
  const cap = (text: string, x: number, y: number, color = theme.faint) => {
    g.fillStyle = color
    g.font = '600 13px Helvetica, ui-sans-serif, system-ui, sans-serif'
    g.fillText(text.toUpperCase(), x, y)
  }
  const ink = (text: string, x: number, y: number, size = 18, weight = '700', color = theme.ink) => {
    g.fillStyle = color
    g.font = `${weight} ${size}px Helvetica, ui-sans-serif, system-ui, sans-serif`
    g.fillText(text, x, y)
  }
  let y = pad
  ink('Нумероскоп', pad, y + 8, 18, '700')
  y += 48
  ink(data.name || 'Профиль', pad, y, 36, '700')
  y += 36
  if (data.date) ink(data.date, pad, y, 16, '400', theme.muted)
  y += 28
  for (const item of items) {
    const bg = item.n != null && theme.tints[item.n] ? theme.tints[item.n] : theme.panel
    const fg = item.n != null && theme.tints[item.n] ? theme.onTint : theme.ink
    g.fillStyle = bg
    roundRect(g, pad, y, W - pad * 2, 128, 28)
    g.fill()
    cap(item.label, pad + 24, y + 32, fg)
    ink(String(item.n ?? '—'), pad + 24, y + 108, 72, '700', fg)
    ink(item.title, pad + 200, y + 88, 24, '700', fg)
    if (item.extra) ink(item.extra, pad + 200, y + 112, 14, '400', fg)
    y += 144
  }
  if (data.karmic.length) {
    cap('Кармические долги', pad, y + 20)
    y += 36
    for (const line of data.karmic) {
      ink(line, pad, y, 16, '400', theme.muted)
      y += 26
    }
    y += 8
  }
  if (data.periods.length) {
    cap('Пинакли и вызовы', pad, y + 20)
    y += 36
    for (const p of data.periods) {
      ink(`${p.label}  ·  ${p.pinnacle} / ${p.challenge}${p.current ? '  ·  сейчас' : ''}`, pad, y, 16, '500')
      y += 28
    }
  }
  ink('Нумероскоп', pad, H - 28, 13, '600', theme.faint)
  return new Promise((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png')
  })
}
