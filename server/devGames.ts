// Your own game builds (Linux or Windows programs, not web pages), copied to the
// TV from a desktop after each build, for testing:
//
//   ~/.var/app/io.itch.itch/config/itch/apps/<folder>/tvgame.json  (required)
//     { "name": "Emerald City" }
//   ~/.var/app/io.itch.itch/config/itch/apps/<folder>/...          the exported game
//
// They live in the itch app's apps folder because the shell already starts
// games from there (launch kind 'itch-game': a Linux build as is, a Windows
// build through Wine, both inside the itch app's Flatpak, with the controller
// handed to the game). tvgame.json marks a folder as yours, so the itch app's
// own installs aren't listed twice. The time it was written is when the build
// landed, shown under the tile.
//
//   GET /dev-games.json -> [{ id, name, updated }]

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { Plugin } from 'vite'

export const DEV_DIR = process.env.TVLAUNCHER_DEV_GAMES_DIR || join(homedir(), '.var/app/io.itch.itch/config/itch/apps')
const MANIFEST = 'tvgame.json'
// The shell's own rule for these folder names (shell/lib/itchgame.cjs)
const FOLDER = /^[\w][\w.\- ]*$/

export interface DevGame {
  id: string // its folder
  name: string
  updated: string // ISO time the build was copied
}

export function listDevGames(dir = DEV_DIR): DevGame[] {
  let names: string[]
  try {
    names = readdirSync(dir)
  } catch {
    return []
  }
  const out: DevGame[] = []
  for (const id of names) {
    if (!FOLDER.test(id) || id.includes('..')) continue
    const file = join(dir, id, MANIFEST)
    let updated: Date
    try {
      updated = statSync(file).mtime
    } catch {
      continue // not one of yours
    }
    let name: unknown
    try {
      name = (JSON.parse(readFileSync(file, 'utf8')) as { name?: unknown }).name
    } catch {
      /* empty or broken: use the folder name */
    }
    out.push({ id, name: typeof name === 'string' && name.trim() ? name.trim().slice(0, 60) : id, updated: updated.toISOString() })
  }
  return out.sort((a, b) => b.updated.localeCompare(a.updated)) // newest build first
}

export function devGamesApi(): Plugin {
  const handler = (
    req: { url?: string },
    res: { statusCode: number; setHeader: (k: string, v: string) => void; end: (b: string) => void },
    next: () => void,
  ) => {
    if (req.url !== '/dev-games.json') return next()
    res.statusCode = 200
    res.setHeader('content-type', 'application/json')
    res.setHeader('cache-control', 'no-store')
    res.end(JSON.stringify(listDevGames()))
  }
  return {
    name: 'dev-games',
    configureServer: (server) => void server.middlewares.use(handler),
    configurePreviewServer: (server) => void server.middlewares.use(handler),
  }
}
