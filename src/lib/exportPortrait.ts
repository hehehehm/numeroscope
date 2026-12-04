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
  accent: string
  onAccent: string
  grid: string
}

export function readTheme(): ExportTheme {
  const s = getComputedStyle(document.documentElement)
  const v = (n: string, fb: string) => (s.getPropertyValue(n).trim() || fb)
  return {
    bg: v('--bg', '#07080c'),
    panel: v('--panel', '#101218'),
    line: v('--line', '#2c3140'),
    ink: v('--ink', '#e6e4dc'),
    muted: v('--muted', '#8b93a3'),
    faint: v('--faint', '#5c6474'),
    accent: v('--accent', '#ecc448'),
    onAccent: v('--on-accent', '#1c1608'),
    grid: v('--grid-line', 'rgba(236,196,72,0.09)'),
  }
}

export function renderPortraitPng(data: PortraitExport, theme: ExportTheme): Promise<Blob> {
  const W = 780
  const pad = 36
  const rows = 8 + data.karmic.length + data.periods.length
  const H = 220 + rows * 46 + 160
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  g.fillStyle = theme.bg
  g.fillRect(0, 0, W, H)
  g.strokeStyle = theme.grid
  g.lineWidth = 1
  for (let x = 0; x < W; x += 24) {
    g.beginPath()
    g.moveTo(x + 0.5, 0)
    g.lineTo(x + 0.5, H)
    g.stroke()
  }
  for (let y = 0; y < H; y += 24) {
    g.beginPath()
    g.moveTo(0, y + 0.5)
    g.lineTo(W, y + 0.5)
    g.stroke()
  }
  const panel = (x: number, y: number, w: number, h: number) => {
    g.fillStyle = theme.panel
    g.fillRect(x, y, w, h)
    g.strokeStyle = theme.line
    g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)
    g.strokeStyle = theme.accent
    g.beginPath()
    g.moveTo(x, y + 12)
    g.lineTo(x, y)
    g.lineTo(x + 12, y)
    g.moveTo(x + w - 12, y)
    g.lineTo(x + w, y)
    g.lineTo(x + w, y + 12)
    g.moveTo(x + w, y + h - 12)
    g.lineTo(x + w, y + h)
    g.lineTo(x + w - 12, y + h)
    g.moveTo(x + 12, y + h)
    g.lineTo(x, y + h)
    g.lineTo(x, y + h - 12)
    g.stroke()
  }
  const cap = (t: string, x: number, y: number) => {
    g.fillStyle = theme.faint
    g.font = '600 11px ui-sans-serif, system-ui, sans-serif'
    g.letterSpacing = '0.12em'
    g.fillText(t.toUpperCase(), x, y)
    g.letterSpacing = '0'
  }
  const ink = (t: string, x: number, y: number, size = 16, weight = '600') => {
    g.fillStyle = theme.ink
    g.font = `${weight} ${size}px ui-sans-serif, system-ui, sans-serif`
    g.fillText(t, x, y)
  }
  const num = (t: string, x: number, y: number, size = 36) => {
    g.fillStyle = theme.ink
    g.font = `500 ${size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
    g.fillText(t, x, y)
  }
  let y = pad
  cap('NUMEROSCOPE  ·  ПОРТРЕТ', pad, y + 4)
  y += 28
  ink(data.name || 'Профиль', pad, y + 8, 28, '600')
  y += 34
  ink(data.date, pad, y, 16, '400')
  g.fillStyle = theme.muted
  y += 24
  const items: [string, number | null, string][] = [
    ['Путь', data.lifePath, data.lifeTitle],
    ['День', data.birthday, data.birthdayTitle],
    ['Судьба', data.destiny, data.destinyTitle],
    ['Душа', data.soul, data.soulTitle],
    ['Личность', data.personality, data.personalityTitle],
  ]
  const cellW = (W - pad * 2) / 5
  panel(pad, y, W - pad * 2, 92)
  items.forEach((it, i) => {
    const x = pad + i * cellW
    cap(it[0], x + 12, y + 22)
    num(it[1] == null ? '—' : String(it[1]), x + 12, y + 58, 32)
    g.fillStyle = theme.muted
    g.font = '400 11px ui-sans-serif, system-ui, sans-serif'
    const title = it[2] || ''
    g.fillText(title.length > 16 ? title.slice(0, 15) + '…' : title, x + 12, y + 78)
  })
  y += 108
  if (data.maturity != null) {
    panel(pad, y, W - pad * 2, 64)
    cap('Число зрелости', pad + 14, y + 22)
    num(String(data.maturity), pad + 14, y + 52, 28)
    ink(data.maturityTitle, pad + 90, y + 50, 16, '500')
    y += 80
  }
  if (data.karmic.length) {
    const h = 40 + data.karmic.length * 28
    panel(pad, y, W - pad * 2, h)
    cap('Кармические долги', pad + 14, y + 22)
    data.karmic.forEach((k, i) => {
      ink(k, pad + 14, y + 48 + i * 28, 15, '400')
    })
    y += h + 16
  }
  if (data.periods.length) {
    const h = 44 + data.periods.length * 32
    panel(pad, y, W - pad * 2, h)
    cap('Пинакли и вызовы', pad + 14, y + 22)
    data.periods.forEach((p, i) => {
      const py = y + 48 + i * 32
      if (p.current) {
        g.fillStyle = theme.accent
        g.fillRect(pad + 14, py - 16, 4, 22)
      }
      ink(p.label, pad + 26, py, 14, '500')
      num(String(p.pinnacle), pad + 420, py, 20)
      ink('вызов ' + p.challenge, pad + 520, py, 14, '400')
    })
    y += h + 16
  }
  if (data.todayDay != null) {
    panel(pad, y, W - pad * 2, 72)
    cap(data.todayLabel, pad + 14, y + 22)
    num(String(data.todayDay), pad + 14, y + 56, 28)
    ink(data.todayTitle, pad + 90, y + 54, 16, '500')
    g.fillStyle = theme.muted
    g.font = '400 14px ui-sans-serif, system-ui, sans-serif'
    g.fillText(data.yearLabel, pad + 90, y + 32)
    y += 88
  }
  cap('нумероскоп', pad, H - 24)
  return new Promise((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png')
  })
}
