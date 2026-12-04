'use client'

/**
 * WatchTogetherProvider — mounts a single watch-together socket connection
 * for the tree and shares it via `useWatchTogether()`.
 *
 * Wrap the viewer (or any subtree that needs watch-together) with this:
 *
 *   <WatchTogetherProvider>
 *     <StoryViewer ... />
 *     <WatchTogetherPanel ... />
 *   </WatchTogetherProvider>
 *
 * The actual socket lifecycle lives in `useWatchTogetherEngine()` (see
 * `src/hooks/use-watch-together.ts`). This component just calls that hook
 * once and provides the result via React context.
 */

import * as React from 'react'
import {
  _WatchTogetherContext,
  useWatchTogetherEngine,
  type WatchTogetherAPI,
} from '@/hooks/use-watch-together'

export interface WatchTogetherProviderProps {
  children: React.ReactNode
}

export function WatchTogetherProvider({
  children,
}: WatchTogetherProviderProps): React.ReactElement {
  const api: WatchTogetherAPI = useWatchTogetherEngine()
  return React.createElement(_WatchTogetherContext.Provider, { value: api }, children)
}
