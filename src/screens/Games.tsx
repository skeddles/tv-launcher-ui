// Games: continue where you left off, Steam, then suggestion rows from the ROMs
// folder (a fresh mix each visit, leaning toward the systems you play). Every
// game, including ROMs Extra, is under All games.

import { useEffect, useMemo, useState } from 'react'
import { Header } from '../components/Header'
import { Tile } from '../components/Tile'
import { emulatorSettingsTile, favoriteGames, recentlyPlayed, suggestedRows } from '../lib/games'
import { devTiles, epicTiles, gameTiles, localTiles, refreshRoms, romTiles, useLibrary } from '../lib/library'
import { goTo } from '../lib/place'
import { ItchInstalledRow } from './Itch'
import { TileRow } from './shared'

/** Games started recently, the ones with a save state to resume first. */
export function ContinueRow({ first }: { first?: boolean }) {
  const lib = useLibrary()
  const recent = recentlyPlayed(lib.roms.games)
  if (recent.length === 0) return null
  const tiles = romTiles(lib, recent)
  return <TileRow first={first} carousel title="Continue playing" tiles={tiles} />
}

/** Games you marked as favorites (tile options → Add to Favorites). */
export function FavoritesRow({ first }: { first?: boolean }) {
  const lib = useLibrary()
  const favs = favoriteGames(lib.roms)
  if (favs.length === 0) return null
  return <TileRow first={first} carousel title="Favorite games" tiles={romTiles(lib, favs)} />
}

const newSeed = () => Math.floor(Math.random() * 2147483646) + 1

function AllGamesTile({ row }: { row: string }) {
  return (
    <>
      <Tile id={`${row}:all-games`} title="All games" color="var(--tile-bg)" onSelect={() => goTo('allgames')} />
      <Tile id={`${row}:itch`} title="itch.io store" color="var(--tile-bg)" onSelect={() => goTo('itch')} />
    </>
  )
}

export function Games() {
  const lib = useLibrary()
  // A new mix each time the page opens, kept while you're on it
  const [seed] = useState(newSeed)
  // Genres are found in the background on the TV: pick up any new ones
  useEffect(() => void refreshRoms(), [])
  const romsLoaded = lib.roms.games.length > 0
  const rows = useMemo(() => suggestedRows(lib.roms, seed), [lib.roms, seed])
  const hasRecent = lib.roms.games.some((g) => g.playedAt)
  // Your builds copied from a desktop first (newest on the left), then your web games
  const yours = [...devTiles(lib.dev), ...localTiles(lib.local, 'game')]

  return (
    <>
      <Header title="Games" />
      <ContinueRow first />
      <FavoritesRow first={!hasRecent} />
      {rows.slice(0, 1).map((r) => (
        <TileRow
          key={r.key}
          first={!hasRecent && favoriteGames(lib.roms).length === 0}
          carousel
          title={r.title}
          tiles={romTiles(lib, r.games)}
          domain="games"
          rowGenre={r.key.startsWith('genre:') ? r.key.slice(6) : undefined}
        />
      ))}
      <TileRow first={!hasRecent && !romsLoaded} title="Steam" tiles={gameTiles(lib.games)} />
      {lib.epic.length > 0 && <TileRow title="Epic Games" tiles={epicTiles(lib.epic)} />}
      <ItchInstalledRow />
      {yours.length > 0 && <TileRow title="Your games" tiles={yours} />}
      {rows.slice(1).map((r) => (
        <TileRow
          key={r.key}
          carousel
          title={r.title}
          tiles={romTiles(lib, r.games)}
          domain="games"
          rowGenre={r.key.startsWith('genre:') ? r.key.slice(6) : undefined}
        />
      ))}
      <TileRow title="More" tiles={romsLoaded ? [emulatorSettingsTile] : []} extra={<AllGamesTile row="More" />} />
    </>
  )
}
