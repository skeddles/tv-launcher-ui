// Your own game builds copied to the TV from a desktop (server/devGames.ts),
// in ~/Games/Dev. The shell starts them (launch kind 'dev-game').

export interface DevGame {
  id: string // its folder in ~/Games/Dev
  name: string
  updated: string // ISO time the build was copied
}

export async function fetchDevGames(): Promise<DevGame[] | null> {
  try {
    const r = await fetch('/dev-games.json', { cache: 'no-store' })
    return r.ok ? ((await r.json()) as DevGame[]) : null
  } catch {
    return null // the fallback build has no server
  }
}

/** "Built 3:42 PM" today, "Built Nov 28, 3:42 PM" before. */
export function builtLabel(iso: string, now = new Date()): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  if (d.toDateString() === now.toDateString()) return `Built ${time}`
  return `Built ${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}, ${time}`
}
