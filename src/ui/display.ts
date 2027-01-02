import { el } from './menu'
export function display(signal: AbortSignal) {
  const full = el('full'),
    help = () => (el('install') as HTMLDialogElement).showModal()
  const standalone = matchMedia('(display-mode: standalone)')
  const install = el('appHelp')
  install.onclick = help
  const sync = () => {
    const app =
      standalone.matches || !!(navigator as Navigator & { standalone?: boolean }).standalone
    install.hidden = app || !document.fullscreenEnabled
    full.hidden = app && !document.fullscreenEnabled
    document.body.dataset.display = app
      ? 'standalone'
      : document.fullscreenElement
        ? 'fullscreen'
        : 'browser'
    full.textContent = document.fullscreenElement
      ? 'Verkleinern'
      : document.fullscreenEnabled
        ? 'Vollbild'
        : 'App installieren'
  }
  standalone.addEventListener('change', sync, { signal })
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
