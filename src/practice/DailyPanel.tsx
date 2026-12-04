import { course } from '../content'
import type { TrackId } from '../content/schema'
import { href } from '../app/router'
import { useProgress } from '../app/progress'
import { dailyStatus } from '../session/daily'
import { nextLesson } from '../session/nextLesson'
import { locale, m } from '../i18n'
import { Inline } from '../ui/Markdown'

const formatDay = (day: string) =>
  new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'numeric' }).format(new Date(`${day}T12:00:00`))

/**
 * Today's daily exercises for a track: what they are, which are solved, and which are still locked
 * behind a lesson. Renders nothing when the track has no daily exercises.
 */
export function DailyPanel({ trackId, showTrack = false }: { trackId: TrackId; showTrack?: boolean }) {
  const { progress } = useProgress()
  const status = dailyStatus(course.daily, trackId, progress)
  const track = course.trackById.get(trackId)
  if (!status || !track) return null

  const lessonTitle = (id: string) => track.lessons.find((l) => l.id === id)?.title ?? id
  const unlocked = status.items.filter((i) => i.unlocked)
  const allSolved = unlocked.length > 0 && unlocked.every((i) => i.solved)
  const next = nextLesson(track.lessons, progress)

  return (
    <section className="daily-panel">
      <div className="daily-head">
        <h2>
          {m.dailyTitle}
          {showTrack ? <span className="daily-track"> · {track.title}</span> : null}
        </h2>
        <span className="muted small">{formatDay(status.day.date)}</span>
      </div>
      {!status.isToday ? <p className="muted small">{m.dailyNotToday}</p> : null}
      <ul className="daily-list">
        {status.items.map((item) => (
          <li key={item.card.id} className={`daily-item ${item.solved ? 'is-solved' : ''} ${item.unlocked ? '' : 'is-locked'}`}>
            <span className="daily-mark" aria-hidden="true">
              {item.solved ? '✓' : item.unlocked ? '•' : '🔒'}
            </span>
            <span>
              <Inline text={item.card.prompt} />
              <span className="daily-meta">
                {item.unlocked ? (item.solved ? m.dailySolved : lessonTitle(item.requires)) : m.dailyLockedItem(lessonTitle(item.requires))}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <div className="actions">
        {unlocked.length > 0 ? (
          <a className={`btn ${allSolved ? 'btn-ghost' : 'btn-primary'}`} href={href({ name: 'daily', track: trackId })}>
            {allSolved ? m.bonusAgain : m.dailyStart}
          </a>
        ) : next ? (
          <a className="btn btn-ghost" href={href({ name: 'lesson', lessonId: next.id })}>
            {m.continueWith(next.title)}
          </a>
        ) : null}
      </div>
    </section>
  )
}
