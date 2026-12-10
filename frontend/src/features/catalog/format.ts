export function playersLabel(min: number, max: number): string {
  if (min === max) return `${min} ${min === 1 ? 'player' : 'players'}`
  return `${min}–${max} players`
}

export function playersAndTime(p: { minPlayers: number; maxPlayers: number; playMinutes: number }) {
  return `${playersLabel(p.minPlayers, p.maxPlayers)} · ${p.playMinutes} min`
}
