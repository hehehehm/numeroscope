import { Capacitor } from '@capacitor/core'
import { Share } from '@capacitor/share'

export type ShareResult = 'shared' | 'copied' | 'saved' | 'failed'

export async function shareText(title: string, text: string): Promise<ShareResult> {
  if (Capacitor.isNativePlatform()) {
    try {
      await Share.share({ title, text, dialogTitle: title })
      return 'shared'
    } catch {
    }
  }
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text })
      return 'shared'
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return 'failed'
    }
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return 'copied'
    }
  } catch {
  }
  try {
    const el = document.createElement('textarea')
    el.value = text
    el.setAttribute('readonly', '')
    el.style.position = 'fixed'
    el.style.left = '-9999px'
    document.body.appendChild(el)
    el.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(el)
    return ok ? 'copied' : 'failed'
  } catch {
    return 'failed'
  }
}

export async function sharePng(blob: Blob, filename: string, title: string): Promise<ShareResult> {
  const file = new File([blob], filename, { type: 'image/png' })
  if (typeof navigator.canShare === 'function') {
    try {
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title, text: title })
        return 'shared'
      }
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return 'failed'
    }
  }
  if (typeof navigator.share === 'function' && !Capacitor.isNativePlatform()) {
    try {
      await navigator.share({ title, text: title, files: [file] })
      return 'shared'
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return 'failed'
    }
  }
  try {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 2000)
    return 'saved'
  } catch {
    return 'failed'
  }
}
