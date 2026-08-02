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
