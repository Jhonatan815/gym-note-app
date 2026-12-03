export const routineKeys = {
  all: ['routine'] as const,
  week: () => ['routine', 'week'] as const,
  dayWeights: (dayId: string, date: string) =>
    ['routine', 'weights', dayId, date] as const,
  dayWeightsRoot: (dayId: string) => ['routine', 'weights', dayId] as const,
}
