const deleteInFlightCharacterIds = new Set<string>()

export function markCharacterDeleteInFlight(characterId: string): () => void {
  deleteInFlightCharacterIds.add(characterId)
  return () => {
    deleteInFlightCharacterIds.delete(characterId)
  }
}

export function isCharacterDeleteInFlight(characterId: string): boolean {
  return deleteInFlightCharacterIds.has(characterId)
}
