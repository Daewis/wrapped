'use client'

import * as React from 'react'

/**
 * PWA provider — registers the service worker on mount and surfaces the
 * beforeinstallprompt event so the InstallPrompt can show at the right moment.
 *
 * The provider intentionally does not render any UI — it just primes two
 * contexts (registration status + deferred prompt) for downstream consumers.
 */

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type PwaContextValue = {
  /** True once the SW has registered and activated. */
  ready: boolean
  /** True if there is an update waiting to be activated. */
  updateAvailable: boolean
  /** Apply the waiting update (reloads the page). */
  applyUpdate: () => void
  /** The deferred install prompt, if the browser has fired beforeinstallprompt. */
  installPrompt: BeforeInstallPromptEvent | null
  /** True if the app is currently running in standalone (installed) mode. */
  isStandalone: boolean
  /** Trigger the install prompt. Returns true if the user accepted. */
  promptInstall: () => Promise<boolean>
  /** Clear the deferred prompt (after dismissal). */
  clearInstallPrompt: () => void
}

const PwaContext = React.createContext<PwaContextValue | null>(null)

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = React.useState(false)
  const [updateAvailable, setUpdateAvailable] = React.useState(false)
  const [installPrompt, setInstallPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null)
  const [isStandalone, setIsStandalone] = React.useState(false)
  const waitingWorkerRef = React.useRef<ServiceWorker | null>(null)

  // Register the SW.
  React.useEffect(() => {
    if (typeof window === 'undefined') return
    if (!('serviceWorker' in navigator)) return
    if (process.env.NODE_ENV !== 'production') {
      // In dev, Next.js's HMR + the SW's caching fight each other. Skip
      // registration unless we are in production so dev stays fast.
      return
    }

    let reg: ServiceWorkerRegistration | null = null
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((r) => {
        reg = r
        setReady(true)
        if (r.waiting) {
          waitingWorkerRef.current = r.waiting
          setUpdateAvailable(true)
        }
        r.addEventListener('updatefound', () => {
          const newWorker = r.installing
          if (!newWorker) return
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              waitingWorkerRef.current = newWorker
              setUpdateAvailable(true)
            }
          })
        })
      })
      .catch((err) => {
        console.warn('[pwa] SW registration failed:', err)
      })

    // Detect standalone (installed) mode.
    const mql = window.matchMedia('(display-mode: standalone)')
    setIsStandalone(mql.matches || (navigator as any).standalone === true)
    const onDisplayChange = () => setIsStandalone(mql.matches)
    mql.addEventListener('change', onDisplayChange)

    return () => {
      mql.removeEventListener('change', onDisplayChange)
    }
  }, [])

  // Capture the deferred install prompt.
  React.useEffect(() => {
    if (typeof window === 'undefined') return
    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', () => setInstallPrompt(null))
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
    }
  }, [])

  const applyUpdate = React.useCallback(() => {
    const worker = waitingWorkerRef.current
    if (!worker) return
    worker.postMessage('SKIP_WAITING')
    // The SW will activate; reload to pick up the new shell.
    window.location.reload()
  }, [])

  const promptInstall = React.useCallback(async () => {
    if (!installPrompt) return false
    await installPrompt.prompt()
    const choice = await installPrompt.userChoice
    setInstallPrompt(null)
    return choice.outcome === 'accepted'
  }, [installPrompt])

  const clearInstallPrompt = React.useCallback(() => setInstallPrompt(null), [])

  const value = React.useMemo<PwaContextValue>(
    () => ({
      ready,
      updateAvailable,
      applyUpdate,
      installPrompt,
      isStandalone,
      promptInstall,
      clearInstallPrompt,
    }),
    [ready, updateAvailable, applyUpdate, installPrompt, isStandalone, promptInstall, clearInstallPrompt],
  )

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>
}

export function usePwa() {
  const ctx = React.useContext(PwaContext)
  if (!ctx) throw new Error('usePwa must be used inside <PwaProvider>')
  return ctx
}
