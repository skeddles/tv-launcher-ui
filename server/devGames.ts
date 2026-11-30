// Your own game builds (Linux or Windows programs, not web pages), copied to the
// TV from a desktop after each build, for testing:
//
//   ~/Games/Dev/<id>/tvgame.json  (required)  { "name": "Emerald City" }
//   ~/Games/Dev/<id>/...                      the exported game
//
// tvgame.json is written by tv-os's tvlauncher-add-game as the build lands, so
// its time is shown under the tile. The shell starts a build with launch kind
// 'dev-game' (tv-os shell/lib/devgame.cjs): a Linux build as is, a Windows
// build through umu-run.
//
//   GET /dev-games.json -> [{ id, name, updated }]

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { Plugin } from 'vite'

export const DEV_DIR = process.env.TVLAUNCHER_DEV_GAMES_DIR || join(homedir(), 'Games/Dev')
const MANIFEST = 'tvgame.json'
// The shell's rule for build ids (tv-os shell/lib/devgame.cjs)
const ID = /^[a-z0-9][a-z0-9-]{0,50}$/

export interface DevGame {
  id: string // its folder in ~/Games/Dev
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
    if (!ID.test(id)) continue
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
