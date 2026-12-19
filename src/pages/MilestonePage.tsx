import { useRef, useState } from 'react'
import { course } from '../content'
import type { Milestone, Project } from '../content/project'
import { href } from '../app/router'
import { useProgress } from '../app/progress'
import { checkAnswer } from '../check/check'
import { learnerFile } from '../content/project'
import { projectStatus } from '../session/project'
import { logAttempt, updateMilestone } from '../storage/progress'
import { m } from '../i18n'
import { answerPlaceholder, checkingLabel, checkMessages, submitHint } from '../practice/answerUi'
import { CardBrief } from '../practice/CardBrief'
import { CodeBlock } from '../ui/CodeBlock'
import { Editor } from '../ui/Editor'
import { FileDiff } from '../ui/FileDiff'
import { Inline, Markdown } from '../ui/Markdown'
import { codeLanguage } from '../ui/highlight'
import { downloadText } from '../ui/download'
import { NotFound } from './NotFound'

/**
 * One project milestone, in three steps: write the function here until its tests pass, add it to
 * the project file on your own computer, and run the program there. The milestone is done when the
 * learner says it ran; that opens the next one.
 */
export function MilestonePage({ milestoneId }: { milestoneId: string }) {
  const { progress } = useProgress()
  const found = course.milestoneById.get(milestoneId)
  if (!found) return <NotFound />
  const { project, milestone } = found
  const status = projectStatus(project, progress)
  const state = status.states[milestone.index]!
  const total = project.milestones.length

  const crumbs = (
    <nav className="crumbs crumbs-split">
      <a href={href({ name: 'project', projectId: project.id })}>← {project.title}</a>
      <span className="muted">{m.milestoneOf(milestone.index + 1, total)}</span>
    </nav>
  )

  if (!status.unlocked || state === 'locked') {
    return (
      <div className="page">
        {crumbs}
        <h1>{milestone.title}</h1>
        <p className="lead">
          {status.unlocked
            ? m.milestoneLockedLong
            : m.projectLocked(
                project.requires
                  .filter((id) => !progress.lessons[id])
                  .map((id) => course.trackById.get(project.track)?.lessons.find((l) => l.id === id)?.title ?? id)
                  .join(', '),
              )}
        </p>
        <a className="btn btn-primary" href={status.current && status.unlocked ? href({ name: 'milestone', milestoneId: status.current.id }) : href({ name: 'project', projectId: project.id })}>
          {status.current && status.unlocked ? m.continueWith(status.current.title) : m.backToProject}
        </a>
      </div>
    )
  }

  return (
    <div className="page milestone">
      {crumbs}
      <h1>{milestone.title}</h1>
      <div className="prose">
        <Markdown source={milestone.intro} codeFallback="js" />
      </div>
      <MilestoneSteps key={milestone.id} project={project} milestone={milestone} />
    </div>
  )
}

function MilestoneSteps({ project, milestone }: { project: Project; milestone: Milestone }) {
  const { progress, update } = useProgress()
  const saved = progress.projects[milestone.id]
  const passed = !milestone.card || !!saved?.passed
  const done = !!saved?.done
  const [ticked, setTicked] = useState<boolean[]>(() => milestone.checklist.map(() => done))
  const checklistDone = ticked.every(Boolean)
  const next = project.milestones[milestone.index + 1]
  const fileChanged = milestone.file !== milestone.previousFile
  const language = codeLanguage(milestone.card?.language ?? 'js')
  const hasCard = !!milestone.card
  /** Helper files the project file starts to import in this milestone: the learner downloads them now. */
  const newHelpers = project.helpers.filter((h) => milestone.file.includes(h.name) && !milestone.previousFile.includes(h.name))
  let step = 0
  const heading = (text: string) => (hasCard ? `${++step} · ${text}` : text)

  const setDone = (value: boolean) =>
    update((p) => ({ ...p, projects: updateMilestone(p.projects, milestone.id, { done: value ? new Date().toISOString() : undefined }) }))

  return (
    <>
      {hasCard ? (
        <ol className="milestone-steps" aria-label={m.milestoneStepsLabel}>
          <li className={passed ? 'is-done' : 'is-current'}>1 · {m.stepCode}</li>
          <li className={done ? 'is-done' : passed ? 'is-current' : ''}>2 · {m.stepAdd}</li>
          <li className={done ? 'is-done' : ''}>3 · {m.stepRun}</li>
        </ol>
      ) : null}

      {milestone.card ? <CodeStep project={project} milestone={milestone} heading={heading(m.stepCode)} /> : null}

      {!passed ? (
        <p className="muted milestone-later">{m.milestonePassFirst}</p>
      ) : (
        <>
          {fileChanged || milestone.add ? (
            <section className="milestone-step">
              <h2>{heading(m.stepAdd)}</h2>
              {milestone.add ? (
                <div className="prose">
                  <Markdown source={milestone.add} codeFallback={language} />
                </div>
              ) : null}
              {newHelpers.length ? (
                <div className="actions">
                  {newHelpers.map((h) => (
                    <button key={h.name} className="btn btn-ghost" onClick={() => downloadText(h.name, h.code)}>
                      {m.downloadFile(h.name)}
                    </button>
                  ))}
                </div>
              ) : null}
              {fileChanged ? (
                <>
                  <p className="label">{milestone.previousFile ? m.changesTo(project.file) : m.newFile(project.file)}</p>
                  <FileDiff before={milestone.previousFile} after={milestone.file} />
                </>
              ) : null}
              <WholeFile project={project} milestone={milestone} />
            </section>
          ) : null}

          <section className="milestone-step">
            <h2>{heading(m.stepRun)}</h2>
            <p>{m.runIntro}</p>
            <CodeBlock code={`node ${project.file}`} language="shell" />
            {milestone.output !== undefined ? (
              <>
                <p className="label">{milestone.input.length ? m.runExpectedWithInput : m.runExpected}</p>
                <CodeBlock code={milestone.output} language="plain" />
              </>
            ) : null}
            <details className="trouble">
              <summary>{m.runTroubleTitle}</summary>
              <ul>
                {m.runTrouble(project.file, project.helpers[0]?.name).map((t, i) => (
                  <li key={i}>
                    <Inline text={t} />
                  </li>
                ))}
              </ul>
            </details>

            {milestone.checklist.length ? (
              <fieldset className="checklist">
                <legend>{m.checklistTitle}</legend>
                {milestone.checklist.map((item, i) => (
                  <label key={i} className="check-row">
                    <input
                      type="checkbox"
                      checked={ticked[i] ?? false}
                      onChange={(e) => setTicked((t) => t.map((v, j) => (j === i ? e.target.checked : v)))}
                    />
                    <span>
                      <Inline text={item} />
                    </span>
                  </label>
                ))}
              </fieldset>
            ) : null}

            <label className="check-row check-ran">
              <input type="checkbox" checked={done} disabled={!checklistDone && !done} onChange={(e) => setDone(e.target.checked)} />
              <span>{m.ranOnMachine}</span>
            </label>
            {!checklistDone && !done ? <p className="muted small">{m.checklistFirst}</p> : null}
          </section>

          {done ? (
            next ? (
              <div className="feedback feedback-right" role="status">
                <p className="feedback-title">{m.milestoneComplete}</p>
                <a className="btn btn-primary" href={href({ name: 'milestone', milestoneId: next.id })}>
                  {m.nextMilestone(next.title)}
                </a>
              </div>
            ) : (
              <div className="feedback feedback-right" role="status">
                <p className="feedback-title">{m.projectCompleteTitle}</p>
                <p>{m.projectCompleteText}</p>
                <div className="actions">
                  <a className="btn btn-primary" href={href({ name: 'track', track: project.track })}>
                    {m.backToTrack}
                  </a>
                  <a className="btn btn-ghost" href={href({ name: 'project', projectId: project.id })}>
                    {m.backToProject}
                  </a>
                </div>
              </div>
            )
          ) : null}
        </>
      )}
    </>
  )
}

/** Step 1: the milestone's function, written and tested here. A passing answer is saved for the project file. */
function CodeStep({ project, milestone, heading }: { project: Project; milestone: Milestone; heading: string }) {
  const card = milestone.card!
  const { progress, update } = useProgress()
  const saved = progress.projects[milestone.id]
  const [answer, setAnswer] = useState(saved?.code ?? '')
  const [checking, setChecking] = useState(false)
  const [result, setResult] = useState<{ correct: boolean; error?: string } | undefined>()
  const [showModel, setShowModel] = useState(false)
  const startedAt = useRef(performance.now())

  const submit = async () => {
    if (checking || !answer.trim()) return
    setChecking(true)
    const res = await checkAnswer(card, answer, checkMessages())
    setChecking(false)
    setResult(res)
    logAttempt({
      cardId: card.id,
      answer,
      correct: res.correct,
      ms: Math.round(performance.now() - startedAt.current),
      usedHint: showModel,
      override: false,
      error: res.error,
      mode: 'project',
      at: new Date().toISOString(),
    })
    if (res.correct) {
      update((p) => ({
        ...p,
        projects: updateMilestone(p.projects, milestone.id, { code: answer, passed: p.projects[milestone.id]?.passed ?? new Date().toISOString() }),
      }))
    }
  }

  return (
    <section className="milestone-step">
      <h2>{heading}</h2>
      <CardBrief card={card} />
      {card.hint ? (
        <p className="hint">
          💡 <Inline text={card.hint} />
        </p>
      ) : null}
      <p className="label">{m.answerLabel}</p>
      <Editor
        language={card.language}
        initialValue={saved?.code ?? ''}
        autoFocus={!saved?.passed}
        onChange={(v) => {
          setAnswer(v)
          setResult(undefined)
        }}
        onSubmit={submit}
        placeholder={answerPlaceholder(card.language)}
        ariaLabel={m.answerLabel}
      />
      <p className="muted small">{submitHint(card.language)}</p>
      <div className="actions">
        <button className="btn btn-primary" onClick={submit} disabled={checking || !answer.trim()}>
          {checking ? checkingLabel(card.language) : m.check}
        </button>
        <button className="btn btn-ghost" onClick={() => setShowModel((s) => !s)}>
          {showModel ? m.hideModelAnswer : m.showModelAnswer}
        </button>
      </div>
      {showModel ? (
        <>
          <p className="label">{m.modelAnswer}</p>
          <CodeBlock code={card.solution} language={codeLanguage(card.language)} />
        </>
      ) : null}
      {result ? (
        <div className={`feedback ${result.correct ? 'feedback-right' : 'feedback-wrong'}`} role="status">
          <p className="feedback-title">{result.correct ? m.milestoneTestsPass(project.file) : m.tryAgain}</p>
          {result.error ? (
            <p className="error">
              {m.errorPrefix}: <code>{result.error}</code>
            </p>
          ) : null}
        </div>
      ) : saved?.passed ? (
        <p className="muted small">{m.milestoneSavedBefore}</p>
      ) : null}
    </section>
  )
}

/** The whole project file so far, with the learner's own code: to look at, copy or download. */
function WholeFile({ project, milestone }: { project: Project; milestone: Milestone }) {
  const { progress } = useProgress()
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const file = learnerFile(project, milestone.index, (id) => progress.projects[id]?.code)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(file)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  return (
    <>
      <div className="actions">
        <button className="btn btn-ghost" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? m.hideWholeFile : m.showWholeFile}
        </button>
        <button className="btn btn-ghost" onClick={copy}>
          {copied ? m.copied : m.copyFile}
        </button>
        <button className="btn btn-ghost" onClick={() => downloadText(project.file, file)}>
          {m.downloadFile(project.file)}
        </button>
      </div>
      {open ? <CodeBlock code={file} language="js" /> : null}
    </>
  )
}
