import { getViennaDateParts, viennaDateTimeToUtc } from './booking'

/** Date inputs always represent Vienna calendar days. */
export function busySlotBounds(date: string, startHour = 0, endHour = 24) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Ungültiges Datum')
  const year = Number(date.slice(0, 4))
  const month = Number(date.slice(5, 7))
  const day = Number(date.slice(8, 10))
  const calendar = new Date(Date.UTC(year, month - 1, day))
  if (calendar.toISOString().slice(0, 10) !== date ||
      !Number.isInteger(startHour) || !Number.isInteger(endHour) ||
      startHour < 0 || endHour > 24 || startHour >= endHour) {
    throw new Error('Ungültiger Zeitraum')
  }
  const start = viennaDateTimeToUtc(year, month, day, startHour)
  const end = endHour === 24
    ? new Date(viennaDateTimeToUtc(
        calendar.getUTCFullYear(), calendar.getUTCMonth() + 1,
        calendar.getUTCDate() + 1, 0,
      ).getTime() - 1)
    : viennaDateTimeToUtc(year, month, day, endHour)
  for (const [instant, hour] of [[start, startHour], [end, endHour]] as const) {
    if (hour === 24) continue
    const matches = (value: Date) => {
      const parts = getViennaDateParts(value)
      return parts.year === year && parts.month === month && parts.day === day &&
        parts.hour === hour && parts.minute === 0
    }
    if (!matches(instant) ||
        matches(new Date(instant.getTime() - 3_600_000)) ||
        matches(new Date(instant.getTime() + 3_600_000))) {
      throw new Error('Nicht eindeutige Wiener Uhrzeit')
    }
  }
  return { start, end }
}

export function splitBusySlotDays(start: Date, end: Date) {
  const first = getViennaDateParts(start)
  const last = getViennaDateParts(end)
  const cursor = new Date(Date.UTC(first.year, first.month - 1, first.day))
  const lastDay = Date.UTC(last.year, last.month - 1, last.day)
  const days: { slot_start: string; slot_end: string }[] = []
  while (cursor.getTime() <= lastDay) {
    const bounds = busySlotBounds(cursor.toISOString().slice(0, 10))
    days.push({ slot_start: bounds.start.toISOString(), slot_end: bounds.end.toISOString() })
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }
  return days
}
