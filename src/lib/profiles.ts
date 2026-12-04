export interface Profile {
  id: string
  label: string
  name: string
  birth: string
  isSelf?: boolean
}

const PROFILES_KEY = 'ns.profiles.v1'
const ACTIVE_KEY = 'ns.activeProfile'
const PARTNER_KEY = 'ns.partnerId'

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    return
  }
}

export function firstWord(name: string): string {
  const w = name.trim().split(/\s+/)[0] ?? ''
  return w
}

export function loadProfiles(): Profile[] {
  const raw = read(PROFILES_KEY)
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Profile[]
      if (Array.isArray(parsed) && parsed.length > 0) {
        if (!parsed.some((p) => p.isSelf)) {
          parsed[0].isSelf = true
          parsed[0].label = parsed[0].label || 'Я'
          parsed[0].id = 'self'
        }
        return parsed
      }
    } catch {
    }
  }
  const name = read('ns.name') ?? ''
  const birth = read('ns.birth') ?? ''
  const list: Profile[] = [{ id: 'self', label: 'Я', name, birth, isSelf: true }]
  const nameB = read('ns.nameB') ?? ''
  const birthB = read('ns.birthB') ?? ''
  if (nameB || birthB) {
    list.push({ id: 'p-partner', label: firstWord(nameB) || 'Профиль', name: nameB, birth: birthB })
  }
  return list
}

export function saveProfiles(profiles: Profile[]) {
  write(PROFILES_KEY, JSON.stringify(profiles))
}

export function loadActiveId(profiles: Profile[]): string {
  const id = read(ACTIVE_KEY)
  if (id && profiles.some((p) => p.id === id)) return id
  return profiles[0].id
}

export function saveActiveId(id: string) {
  write(ACTIVE_KEY, id)
}

export function loadPartnerId(profiles: Profile[]): string {
  const id = read(PARTNER_KEY)
  if (id && profiles.some((p) => p.id === id)) return id
  const other = profiles.find((p) => !p.isSelf)
  return other?.id ?? ''
}

export function savePartnerId(id: string) {
  write(PARTNER_KEY, id)
}

export function newProfile(name = '', birth = '', label?: string): Profile {
  return {
    id: `p-${Date.now()}`,
    label: label?.trim() || firstWord(name) || 'Профиль',
    name,
    birth,
  }
}

function hasIdentity(p: Profile): boolean {
  return Boolean(p.name.trim() && p.birth)
}

export function needsOnboarding(profiles: Profile[]): boolean {
  if (profiles.some(hasIdentity)) return false
  return read('ns.onboarded') !== '1'
}

export function markOnboarded() {
  write('ns.onboarded', '1')
}
