import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { PERSONAL_DAY } from './meanings'
import { addDays, forecast, formatDate, parseDate, type BirthDate } from './numerology'

export interface NotifySettings {
  enabled: boolean
  time: string
}

const KEY = 'ns.notify.v1'
const BASE_ID = 7100
const DAYS_AHEAD = 14

export function loadNotify(): NotifySettings {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const v = JSON.parse(raw) as Partial<NotifySettings>
      return { enabled: Boolean(v.enabled), time: /^\d{2}:\d{2}$/.test(v.time ?? '') ? (v.time as string) : '09:00' }
    }
  } catch {
  }
  return { enabled: false, time: '09:00' }
}

export function saveNotify(s: NotifySettings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
  }
}

export function isNative(): boolean {
  return Capacitor.isNativePlatform()
}

function isoOf(d: BirthDate): string {
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`
}

export function dayForecastText(birth: string, target: BirthDate): { title: string; body: string } {
  const b = parseDate(birth)
  if (!b) return { title: 'Нумероскоп · прогноз дня', body: 'Откройте приложение и укажите дату рождения в профиле.' }
  const f = forecast(b, target)
  const m = PERSONAL_DAY[f.personalDay]
  return {
    title: `Личный день ${f.personalDay} · ${m.title}`,
    body: `${formatDate(target)}. ${m.lead}`,
  }
}

async function cancelAll() {
  const pending = await LocalNotifications.getPending()
  const ours = pending.notifications.filter((n) => n.id >= BASE_ID && n.id < BASE_ID + 100)
  if (ours.length) await LocalNotifications.cancel({ notifications: ours.map((n) => ({ id: n.id })) })
}

export async function applyNotify(settings: NotifySettings, birth: string): Promise<string> {
  saveNotify(settings)
  if (!isNative()) {
    return settings.enabled ? 'Уведомления работают в Android-приложении. В браузере они не отправляются.' : 'Выключено.'
  }
  try {
    await cancelAll()
    if (!settings.enabled) return 'Уведомления выключены.'
    const perm = await LocalNotifications.requestPermissions()
    if (perm.display !== 'granted') return 'Нет разрешения на уведомления. Разрешите их в настройках Android.'
    const [hh, mm] = settings.time.split(':').map(Number)
    const now = new Date()
    const today: BirthDate = { day: now.getDate(), month: now.getMonth() + 1, year: now.getFullYear() }
    const list = []
    for (let i = 0; i < DAYS_AHEAD; i++) {
      const d = addDays(today, i)
      const at = new Date(d.year, d.month - 1, d.day, hh, mm, 0)
      if (at.getTime() <= now.getTime()) continue
      const t = dayForecastText(birth, d)
      list.push({
        id: BASE_ID + i,
        title: t.title,
        body: t.body,
        schedule: { at, allowWhileIdle: true },
        extra: { iso: isoOf(d) },
      })
    }
    if (list.length) await LocalNotifications.schedule({ notifications: list })
    return `Включено: каждый день в ${settings.time}. Прогноз обновляется при открытии приложения.`
  } catch {
    return 'Не удалось настроить уведомления.'
  }
}
