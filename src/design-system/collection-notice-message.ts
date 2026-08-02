export type CollectionNoticeMessage = Readonly<{
  id: string
  title: string
  message: string
}>

export function travelStampNotice(
  newCityNames: readonly string[],
  discoveredCount: number,
  totalCities: number,
): Omit<CollectionNoticeMessage, 'id'> | null {
  if (newCityNames.length === 0) return null
  return {
    title: newCityNames.length === 1
      ? `Novo carimbo desbloqueado: ${newCityNames[0]}.`
      : `${newCityNames.length} novos carimbos desbloqueados.`,
    message: `Passaporte MG · ${discoveredCount}/${totalCities} cidades.`,
  }
}

export function achievementNotice(
  title: string,
  unlockedCount: number,
  totalAchievements: number,
): Omit<CollectionNoticeMessage, 'id'> {
  return {
    title: `Conquista: ${title}.`,
    message: `Coleção · ${unlockedCount}/${totalAchievements} conquistas.`,
  }
}

export function secretNotice(
  title: string,
  unlockedCount: number,
  totalSecrets: number,
): Omit<CollectionNoticeMessage, 'id'> {
  return {
    title: `Segredo: ${title}.`,
    message: `Coleção · ${unlockedCount}/${totalSecrets} segredos.`,
  }
}

/** One toast for one unlock, or a batch title when several unlock together. */
export function batchProgressNotice(input: Readonly<{
  kind: 'conquistas' | 'segredos'
  titles: readonly string[]
  unlockedCount: number
  total: number
}>): Omit<CollectionNoticeMessage, 'id'> | null {
  if (input.titles.length === 0) return null
  if (input.titles.length === 1) {
    return input.kind === 'conquistas'
      ? achievementNotice(input.titles[0]!, input.unlockedCount, input.total)
      : secretNotice(input.titles[0]!, input.unlockedCount, input.total)
  }
  if (input.kind === 'conquistas') {
    return {
      title: `Conquistas: ${input.titles.length} desbloqueadas.`,
      message: `Coleção · ${input.unlockedCount}/${input.total} conquistas.`,
    }
  }
  return {
    title: `Segredos: ${input.titles.length} descobertos.`,
    message: `Coleção · ${input.unlockedCount}/${input.total} segredos.`,
  }
}
