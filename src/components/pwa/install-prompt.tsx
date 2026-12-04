'use client'

import * as React from 'react'
import { Download, X, RefreshCw } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { usePwa } from './pwa-provider'
import { Button } from '@/components/ui/button'
import { copy } from '@/lib/copy'

/**
 * InstallPrompt — a dismissible banner that appears when the browser has
 * fired `beforeinstallprompt`. Shown only on the dashboard (mounted there)
 * so it does not nag landing-page visitors.
 *
 * Also surfaces an "update available" toast when the service worker has a
 * new version waiting.
 */
export function InstallPrompt() {
  const { installPrompt, promptInstall, clearInstallPrompt, updateAvailable, applyUpdate } = usePwa()
  const [dismissed, setDismissed] = React.useState(false)
  const [installing, setInstalling] = React.useState(false)

  const showInstall = Boolean(installPrompt) && !dismissed

  const onInstall = async () => {
    setInstalling(true)
    const accepted = await promptInstall()
    setInstalling(false)
    if (!accepted) {
      // User dismissed the native prompt — hide our banner too.
      setDismissed(true)
    }
  }

  return (
    <AnimatePresence>
      {updateAvailable ? (
        <motion.div
          key="update"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-4"
          role="status"
          aria-live="polite"
        >
          <div className="flex w-full max-w-md items-center gap-3 rounded-2xl border border-border bg-surface/95 p-3 shadow-2xl backdrop-blur">
            <RefreshCw className="h-5 w-5 shrink-0 text-brand" aria-hidden />
            <p className="flex-1 text-sm">A new version of Wrapped is ready.</p>
            <Button size="sm" onClick={applyUpdate} className="h-8">
              Update
            </Button>
          </div>
        </motion.div>
      ) : showInstall ? (
        <motion.div
          key="install"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-4"
          role="dialog"
          aria-label="Install Wrapped"
        >
          <div className="flex w-full max-w-md items-center gap-3 rounded-2xl border border-border bg-surface/95 p-3 shadow-2xl backdrop-blur">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-gradient text-white">
              <Download className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Install Wrapped</p>
              <p className="truncate text-xs text-muted-foreground">
                Add to your home screen for faster access.
              </p>
            </div>
            <Button size="sm" onClick={onInstall} disabled={installing} className="h-8">
              {installing ? 'Installing…' : 'Install'}
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Dismiss"
              className="h-8 w-8 shrink-0"
              onClick={() => {
                setDismissed(true)
                clearInstallPrompt()
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

void copy // re-exported for future i18n wiring; suppress unused warning for now
