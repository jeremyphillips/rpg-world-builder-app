/**
 * Same-process guard while a character delete cascade runs. Assignment outcome
 * resolution consults this so a concurrent delete does not classify as applied;
 * it is not durable across API processes — MongoDB transactions own commit safety.
 */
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
