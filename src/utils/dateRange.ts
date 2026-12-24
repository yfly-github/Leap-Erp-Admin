export type PresetKey = 'today' | 'yesterday' | '7days' | '30days' | '3months' | 'month' | 'all'
export interface CalendarDay {
  key: string
  day: number
  inMonth: boolean
}

export function dateKey(value: Date) {
  return [
    value.getFullYear(),
    String(value.getMonth() + 1).padStart(2, '0'),
    String(value.getDate()).padStart(2, '0'),
  ].join('-')
}

export function parseDateKey(value: string) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function presetRange(key: PresetKey, now = new Date()): [string, string] {
  if (key === 'all') return ['', '']
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const start = new Date(end)
  if (key === 'yesterday') {
    end.setDate(end.getDate() - 1)
    start.setTime(end.getTime())
  } else if (key === '7days' || key === '30days') {
    start.setDate(start.getDate() - (key === '7days' ? 6 : 29))
  } else if (key === '3months') {
    const day = start.getDate()
    start.setDate(1)
    start.setMonth(start.getMonth() - 3)
    const lastDay = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()
    start.setDate(Math.min(day, lastDay))
  } else if (key === 'month') {
    start.setDate(1)
  }
  return [dateKey(start), dateKey(end)]
}

export function calendarDays(year: number, month: number): CalendarDay[] {
  const first = new Date(year, month, 1)
  const grid = new Date(year, month, 1 - ((first.getDay() + 6) % 7))
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(grid.getFullYear(), grid.getMonth(), grid.getDate() + index)
    return { key: dateKey(date), day: date.getDate(), inMonth: date.getMonth() === month }
  })
}
