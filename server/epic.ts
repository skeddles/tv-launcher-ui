// Epic games installed with Heroic (Flathub com.heroicgameslauncher.hgl), read
// from the files Heroic's Epic part (legendary) keeps; read only.
//
//   GET /epic-games.json -> [{ id, title, image }]
//
//   <config>/installed.json      { "<app name>": { title, install_path, is_dlc, ... } }
//   <config>/metadata/<app name>.json   metadata.keyImages: the store's pictures

import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { Plugin } from 'vite'

const CONFIG = join(homedir(), '.var/app/com.heroicgameslauncher.hgl/config/heroic/legendaryConfig/legendary')
const ID = /^[\w-]+$/

export interface EpicGame {
  id: string // Epic's app name, which Heroic starts it by
  title: string
  image: string | null
}

interface Installed {
  title?: string
  install_path?: string
  is_dlc?: boolean
}

function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

/** The wide store picture (tiles are wide), else the tall one. */
function picture(dir: string, id: string): string | null {
  const meta = readJson(join(dir, 'metadata', `${id}.json`)) as { metadata?: { keyImages?: Array<{ type?: string; url?: string }> } } | null
  const images = meta?.metadata?.keyImages
  if (!Array.isArray(images)) return null
  for (const type of ['DieselGameBox', 'DieselGameBoxTall']) {
    const url = images.find((i) => i.type === type)?.url
    if (url?.startsWith('https://')) return url
  }
  return null
}

export function listEpicGames(dir = CONFIG): EpicGame[] {
  const installed = readJson(join(dir, 'installed.json'))
  if (!installed || typeof installed !== 'object') return []
  return Object.entries(installed as Record<string, Installed>)
    .filter(([id, g]) => ID.test(id) && g && !g.is_dlc && g.install_path && existsSync(g.install_path))
    .map(([id, g]) => ({ id, title: g.title || id, image: picture(dir, id) }))
    .sort((a, b) => a.title.localeCompare(b.title))
}

export function epicApi(): Plugin {
  const handle = (
    req: { url?: string },
    res: { setHeader: (k: string, v: string) => void; end: (b: string) => void },
    next: () => void,
  ) => {
    if (req.url !== '/epic-games.json') return next()
    res.setHeader('content-type', 'application/json')
    res.setHeader('cache-control', 'no-store')
    res.end(JSON.stringify(listEpicGames()))
  }
  return {
    name: 'epic-games',
    configureServer: (server) => void server.middlewares.use(handle),
    configurePreviewServer: (server) => void server.middlewares.use(handle),
  }
}
