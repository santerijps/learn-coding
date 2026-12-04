import { z } from 'zod'
import { cardSchema, type DeckCard, type Track, type TrackId } from './schema'

/**
 * Daily exercises: two new cards a day, generated ahead of time by scripts/daily.ts and checked by
 * the same content tests as the lessons. They live in src/content/<locale>/daily/YYYY-MM.yaml and,
 * like bonus exercises, never enter the review schedule.
 */

/** The tracks that have daily exercises. */
export const DAILY_TRACKS: TrackId[] = ['js']
/** Exercises per day: one on a basic lesson, one that combines later topics. */
export const DAILY_PER_DAY = 2

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'dates are YYYY-MM-DD')

export const dailyDaySchema = z.strictObject({
  date,
  exercises: z
    .array(
      z.strictObject({
        /** The lesson the exercise needs: it unlocks once the learner has completed this lesson. */
        requires: z.string().min(1),
        card: cardSchema,
      }),
    )
    .length(DAILY_PER_DAY),
})

/** One day's exercises, as the app uses them. */
export type DailyDay = {
  date: string
  track: TrackId
  exercises: { requires: string; card: DeckCard }[]
}

/** The id of a day's n:th exercise (1-based). Built from the date, so an id is never reused. */
export const dailyCardId = (track: TrackId, day: string, n: number) => `${track}-daily-${day}-${n}`

/** A month file's parsed YAML: a list of days. */
export type DailySource = { track: TrackId; months: unknown[] }

/** Validates raw daily files into days sorted by date. Throws with the date and field path on any problem. */
export function buildDaily(sources: DailySource[], tracks: Track[]): DailyDay[] {
  const days: DailyDay[] = []
  for (const src of sources) {
    const track = tracks.find((t) => t.id === src.track)
    if (!track) throw new Error(`daily: unknown track "${src.track}"`)
    const seen = new Set<string>()
    for (const raw of src.months.flatMap((month) => (Array.isArray(month) ? month : [month]))) {
      const result = dailyDaySchema.safeParse(raw)
      if (!result.success) {
        const issues = result.error.issues.map((x) => `${x.path.join('.')}: ${x.message}`).join('; ')
        throw new Error(`${src.track} daily ${(raw as { date?: string })?.date ?? '?'}: ${issues}`)
      }
      const day = result.data
      if (seen.has(day.date)) throw new Error(`${src.track} daily: duplicate date ${day.date}`)
      seen.add(day.date)
      days.push({
        date: day.date,
        track: track.id,
        exercises: day.exercises.map(({ requires, card }, i) => {
          const where = `${src.track} daily ${day.date} #${i + 1}`
          const lesson = track.lessons.find((l) => l.id === requires)
          if (!lesson) throw new Error(`${where}: unknown lesson "${requires}"`)
          if (card.id !== dailyCardId(track.id, day.date, i + 1)) throw new Error(`${where}: id must be ${dailyCardId(track.id, day.date, i + 1)}`)
          if (card.check !== 'test') throw new Error(`${where}: daily exercises are test cards`)
          return { requires, card: { ...card, lessonId: lesson.id, lessonTitle: lesson.title, track: track.id, language: track.language } }
        }),
      })
    }
  }
  return days.sort((a, b) => a.date.localeCompare(b.date))
}

/**
 * The day to show on `today` (a local YYYY-MM-DD date): today's exercises, or the latest earlier
 * ones if the generator has fallen behind. Days are generated ahead, so a learner whose date is
 * ahead of UTC still finds theirs.
 */
export function dailyFor(days: DailyDay[], track: TrackId, today: string): DailyDay | undefined {
  let found: DailyDay | undefined
  for (const day of days) if (day.track === track && day.date <= today) found = day
  return found
}
