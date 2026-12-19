import { course } from '../content'
import type { TrackId } from '../content/schema'
import { href } from '../app/router'
import { useProgress } from '../app/progress'
import { projectStatus } from '../session/project'
import { m } from '../i18n'

/** A track's projects on the track page: progress, the next milestone, or what still locks them. */
export function ProjectsPanel({ trackId }: { trackId: TrackId }) {
  const { progress } = useProgress()
  const track = course.trackById.get(trackId)
  const projects = course.projects.filter((p) => p.track === trackId)
  if (!track || projects.length === 0) return null
  const lessonTitle = (id: string) => track.lessons.find((l) => l.id === id)?.title ?? id

  return (
    <section className="projects">
      <h2>{m.projectsTitle}</h2>
      <p className="muted">{m.projectsIntro}</p>
      {projects.map((project) => {
        const status = projectStatus(project, progress)
        const total = project.milestones.length
        const missing = project.requires.filter((id) => !progress.lessons[id])
        return (
          <article key={project.id} className={`project-card ${status.unlocked ? '' : 'is-locked'}`}>
            <div className="project-card-head">
              <h3>
                <a href={href({ name: 'project', projectId: project.id })}>{project.title}</a>
              </h3>
              <span className="muted small">
                <code>{project.file}</code> · {m.milestoneCount(total)}
              </span>
            </div>
            <p>{project.summary}</p>
            {status.unlocked ? (
              <>
                <div className="meter" aria-hidden="true">
                  <div style={{ width: `${(status.done / total) * 100}%` }} />
                </div>
                <p className="muted small">{m.milestonesDone(status.done, total)}</p>
                <div className="actions">
                  <a className="btn btn-primary" href={status.current ? href({ name: 'milestone', milestoneId: status.current.id }) : href({ name: 'project', projectId: project.id })}>
                    {!status.current ? m.projectOpen : status.done === 0 ? m.projectStart : m.continueWith(`${status.current.index + 1} · ${status.current.title}`)}
                  </a>
                </div>
              </>
            ) : (
              <p className="muted small">{m.projectLocked(missing.map(lessonTitle).join(', '))}</p>
            )}
          </article>
        )
      })}
    </section>
  )
}
