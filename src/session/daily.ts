import { dailyFor, type DailyDay } from '../content/daily'
import type { DeckCard, TrackId } from '../content/schema'
import { localDay, type Progress } from '../storage/progress'

export type DailyItem = {
  card: DeckCard
  /** The lesson the exercise needs: it is locked until that lesson is completed. */
  requires: string
  unlocked: boolean
  solved: boolean
}

export type DailyStatus = {
  day: DailyDay
  /** False when the newest exercises are from an earlier day (the generator has fallen behind). */
  isToday: boolean
  items: DailyItem[]
}

/** The daily exercises to show the learner now, or undefined when the track has none. */
export function dailyStatus(days: DailyDay[], track: TrackId, progress: Progress, now = new Date()): DailyStatus | undefined {
  const today = localDay(now)
  const day = dailyFor(days, track, today)
  if (!day) return undefined
  const solved = progress.daily[day.date] ?? []
  return {
    day,
    isToday: day.date === today,
    items: day.exercises.map(({ card, requires }) => ({
      card,
      requires,
      unlocked: !!progress.lessons[requires],
      solved: solved.includes(card.id),
    })),
  }
}
