// Epic games installed with Heroic (server/epic.ts lists them). Heroic starts
// them without its own window and quits when the game closes.

import type { LaunchTarget } from './bridge'

export const HEROIC_APP = 'com.heroicgameslauncher.hgl'

export interface EpicGame {
  id: string // Epic's app name
  title: string
  image: string | null
}

export async function fetchEpicGames(): Promise<EpicGame[]> {
  try {
    const r = await fetch('/epic-games.json', { cache: 'no-store' })
    return r.ok ? ((await r.json()) as EpicGame[]) : []
  } catch {
    return [] // the fallback build has no server
  }
}

export function epicPlay(id: string): LaunchTarget {
  return { kind: 'flatpak', appId: HEROIC_APP, args: ['--no-gui', `heroic://launch?appName=${encodeURIComponent(id)}&runner=legendary`] }
}
