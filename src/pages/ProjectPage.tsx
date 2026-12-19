import { course } from '../content'
import { href } from '../app/router'
import { useProgress } from '../app/progress'
import { downloadableFile, projectStatus } from '../session/project'
import { m } from '../i18n'
import { Markdown } from '../ui/Markdown'
import { codeLanguage } from '../ui/highlight'
import { downloadText } from '../ui/download'
import { NotFound } from './NotFound'

/** A project's overview: its files, what it needs, and the milestones from start to finish. */
export function ProjectPage({ projectId }: { projectId: string }) {
  const { progress } = useProgress()
  const project = course.projectById.get(projectId)
  const track = project && course.trackById.get(project.track)
  if (!project || !track) return <NotFound />

  const status = projectStatus(project, progress)
  const total = project.milestones.length
  const setupLesson = track.lessons[0]

  return (
    <div className="page">
      <nav className="crumbs">
        <a href={href({ name: 'track', track: track.id })}>← {track.title}</a>
      </nav>
      <p className="eyebrow">{m.projectEyebrow}</p>
      <h1>{project.title}</h1>
      <div className="prose">
        <Markdown source={project.intro} codeFallback={codeLanguage(track.language)} />
      </div>

      <div className="project-boxes">
        <section className="project-box">
          <h2>{m.projectFiles}</h2>
          <ul className="project-files">
            <li>
              <code>{project.file}</code> <span className="muted small">{m.projectFileYours}</span>
            </li>
            {project.helpers.map((h) => (
              <li key={h.name}>
                <code>{h.name}</code> <span className="muted small">{m.projectFileHelper}</span>
              </li>
            ))}
          </ul>
          <div className="actions">
            {project.helpers.map((h) => (
              <button key={h.name} className="btn btn-ghost" onClick={() => downloadText(h.name, h.code)}>
                {m.downloadFile(h.name)}
              </button>
            ))}
            {status.unlocked ? (
              <button className="btn btn-ghost" onClick={() => downloadText(project.file, downloadableFile(project, progress))}>
                {m.projectDownload}
              </button>
            ) : null}
          </div>
        </section>
        <section className="project-box">
          <h2>{m.projectNeed}</h2>
          <ul className="project-needs">
            {setupLesson ? (
              <li>
                {m.projectNeedSetup} (<a href={href({ name: 'lesson', lessonId: setupLesson.id })}>{setupLesson.title}</a>)
              </li>
            ) : null}
            {project.requires.map((id) => {
              const lesson = track.lessons.find((l) => l.id === id)
              const done = !!progress.lessons[id]
              return (
                <li key={id} className={done ? 'is-done' : undefined}>
                  {done ? <span aria-hidden="true">✓ </span> : null}
                  <a href={href({ name: 'lesson', lessonId: id })}>{lesson?.title ?? id}</a>
                  {done ? <span className="visually-hidden"> ({m.lessonDone})</span> : null}
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      {!status.unlocked ? <p className="feedback feedback-wrong">{m.projectLockedLong}</p> : null}

      <div className="project-progress">
        <span>{m.milestonesDone(status.done, total)}</span>
        <div className="meter" aria-hidden="true">
          <div style={{ width: `${(status.done / total) * 100}%` }} />
        </div>
      </div>

      <h2>{m.milestones}</h2>
      <ol className="lesson-list">
        {project.milestones.map((ms, i) => {
          const state = status.states[i]!
          const p = progress.projects[ms.id]
          const note =
            state === 'done' ? m.milestoneDone : p?.passed ? m.milestonePassed : state === 'open' ? m.lessonNext : m.milestoneLocked
          const inner = (
            <>
              <span className="lesson-no" aria-hidden="true">
                {state === 'done' ? '✓' : i + 1}
              </span>
              <span className="lesson-text">
                <span className="lesson-title">{ms.title}</span>
                <span className="lesson-summary">{note}</span>
              </span>
            </>
          )
          const open = status.unlocked && state !== 'locked'
          return (
            <li key={ms.id}>
              {open ? (
                <a className={`lesson-row ${state === 'done' ? 'is-done' : ''} ${state === 'open' ? 'is-next' : ''}`} href={href({ name: 'milestone', milestoneId: ms.id })}>
                  {inner}
                </a>
              ) : (
                <div className="lesson-row is-locked">{inner}</div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
