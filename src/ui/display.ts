import { el } from './menu'
export function display(signal: AbortSignal) {
  const full = el('full'),
    help = () => (el('install') as HTMLDialogElement).showModal()
  const sync = () => {
    full.textContent = document.fullscreenElement
      ? 'Verkleinern'
      : document.fullscreenEnabled
        ? 'Vollbild'
        : 'App installieren'
  }
  sync()
  document.addEventListener('fullscreenchange', sync, { signal })
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen()
      else help()
    } catch {
      help()
    }
  }
  if ('serviceWorker' in navigator && import.meta.env.PROD)
    void navigator.serviceWorker
      .register(import.meta.env.BASE_URL + 'service.js', { updateViaCache: 'none' })
      .catch(() => {})
}
