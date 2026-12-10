export const cycleKeys = {
  all: ['financial', 'cycle'] as const,
  current: () => [...cycleKeys.all, 'current'] as const,
  range: (month: string) => [...cycleKeys.all, 'range', month] as const,
  list: () => [...cycleKeys.all, 'list'] as const,
}
