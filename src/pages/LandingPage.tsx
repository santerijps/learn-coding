import { useEffect, useRef, useState } from 'react'
import { course } from '../content'
import type { DeckCard, TrackId } from '../content/schema'
import { href } from '../app/router'
import { checkAnswer } from '../check/check'
import { preloadPython } from '../check/python'
import { answerPlaceholder, checkingLabel, checkMessages, submitHint } from '../practice/answerUi'
import { CardBrief } from '../practice/CardBrief'
import { LOCALES, m } from '../i18n'
import { Editor } from '../ui/Editor'
import { CodeBlock } from '../ui/CodeBlock'
import { AnswerDiff } from '../ui/AnswerDiff'
import { highlightLines } from '../ui/highlight'
import { Inline } from '../ui/Markdown'

/** The card typed out in the hero animation. */
const HERO_CARD = 'js-function-is-even'
/** One easy sample card per track for the "try it now" section. */
const DEMO_CARDS = ['js-function-boolean', 'py-def-bool', 'git-switch-create']

/** The short label on each track's tile. */
const TRACK_MARKS: Record<TrackId, string> = { js: 'JS', py: 'Py', git: 'git', logic: '∧∨' }

const prefersReducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The marketing landing page (#/welcome), linked from the home page footer and meant to be shared as
 * a direct link. The sample cards are real course cards, checked by the real checker,
 * but nothing is logged or scheduled.
 */
export function LandingPage() {
  const t = m.landing
  const tryRef = useRef<HTMLElement>(null)

  useEffect(() => {
    document.title = t.pageTitle
    return () => {
      document.title = m.appName
    }
  }, [t])

  const lessons = course.tracks.reduce((n, track) => n + track.lessons.length, 0)
  const exercises = course.deck.length + course.bonusDeck.length
  const firstTrack = course.tracks[0]!

  const scrollToTry = () => tryRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })

  return (
    <div className="landing">
      <section className="l-hero">
        <div className="l-hero-text">
          <p className="l-eyebrow">{t.eyebrow}</p>
          <h1>
            {t.heroTitle} <span className="l-accent">{t.heroTitleAccent}</span>
          </h1>
          <p className="l-lead">{t.heroLead}</p>
          <div className="actions">
            <a className="btn btn-primary btn-lg" href={href({ name: 'home' })}>
              {t.ctaStart}
            </a>
            <button type="button" className="btn btn-ghost btn-lg" onClick={scrollToTry}>
              {t.ctaTry} ↓
            </button>
          </div>
          <p className="l-note">{t.ctaNote}</p>
        </div>
        <HeroMock />
      </section>

      <section className="l-section l-problem" aria-labelledby="l-problem">
        <h2 id="l-problem">{t.problemTitle}</h2>
        <div className="l-grid l-grid-3">
          {t.problems.map((p) => (
            <div key={p.title} className="l-pain">
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </div>
          ))}
        </div>
        <p className="l-answer">{t.problemAnswer}</p>
      </section>

      <section className="l-section" aria-labelledby="l-features">
        <p className="l-eyebrow">{t.featuresEyebrow}</p>
        <h2 id="l-features">{t.featuresTitle}</h2>
        <div className="l-grid l-grid-3">
          {t.features.map((f) => (
            <div key={f.title} className="l-feature">
              <span className="l-icon" aria-hidden="true">
                {f.icon}
              </span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="l-section l-try" ref={tryRef} aria-labelledby="l-try">
        <p className="l-eyebrow">{t.tryEyebrow}</p>
        <h2 id="l-try">{t.tryTitle}</h2>
        <p className="l-lead">{t.tryLead}</p>
        <TryCard remaining={course.deck.length - 1} />
      </section>

      <section className="l-section" aria-labelledby="l-steps">
        <h2 id="l-steps">{t.stepsTitle}</h2>
        <ol className="l-steps">
          {t.steps.map((s, i) => (
            <li key={s.title}>
              <span className="l-step-no" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="l-section" aria-labelledby="l-compare">
        <h2 id="l-compare">{t.compareTitle}</h2>
        <div className="l-compare-scroll">
          <table className="l-compare">
            <thead>
              <tr>
                <th scope="col">
                  <span className="visually-hidden">{t.compareFeature}</span>
                </th>
                <th scope="col" className="l-us">
                  {t.compareUs}
                </th>
                <th scope="col">{t.compareThem}</th>
              </tr>
            </thead>
            <tbody>
              {t.compareRows.map((r) => (
                <tr key={r.label}>
                  <th scope="row">{r.label}</th>
                  <td className="l-us">
                    <span className="l-yes" aria-hidden="true">
                      ✓
                    </span>{' '}
                    {r.us}
                  </td>
                  <td className="muted">{r.them}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="l-section" aria-labelledby="l-tracks">
        <h2 id="l-tracks">{t.tracksTitle}</h2>
        <p className="l-lead">{t.tracksLead}</p>
        <div className="l-grid l-grid-3">
          {course.tracks.map((track) => {
            const cards = [...course.deck, ...course.bonusDeck].filter((c) => c.track === track.id).length
            return (
              <a key={track.id} className={`l-track l-track-${track.id}`} href={href({ name: 'track', track: track.id })}>
                <span className="l-track-mark" aria-hidden="true">
                  {TRACK_MARKS[track.id]}
                </span>
                <h3>{track.title}</h3>
                <p>{track.description}</p>
                <p className="muted small">{t.trackStats(track.lessons.length, cards)}</p>
                <span className="l-track-cta">{t.trackCta(track.title)} →</span>
              </a>
            )
          })}
        </div>
      </section>

      <section className="l-stats" aria-label={m.stats}>
        <Stat value={String(lessons)} label={t.statLessons} />
        <Stat value={String(exercises)} label={t.statExercises} />
        <Stat value={String(LOCALES.length)} label={t.statLanguages} />
        <Stat value="0" label={t.statPrice} />
      </section>

      <section className="l-section l-teachers" aria-labelledby="l-teachers">
        <h2 id="l-teachers">{t.teachersTitle}</h2>
        <p>{t.teachersText}</p>
      </section>

      <section className="l-section l-faq" aria-labelledby="l-faq">
        <h2 id="l-faq">{t.faqTitle}</h2>
        {t.faq.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>

      <section className="l-final">
        <h2>{t.finalTitle}</h2>
        <p>{t.finalLead}</p>
        <div className="actions">
          <a className="btn btn-primary btn-lg" href={href({ name: 'home' })}>
            {t.finalCta}
          </a>
          <a className="btn btn-ghost btn-lg" href={href({ name: 'track', track: firstTrack.id })}>
            {t.trackCta(firstTrack.title)}
          </a>
        </div>
      </section>
    </div>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="l-stat">
      <span className="l-stat-value">{value}</span>
      <span className="l-stat-label">{label}</span>
    </div>
  )
}

/** A practice card that types its own model answer, passes its tests and gets scheduled, on a loop. */
function HeroMock() {
  const t = m.landing
  const card = course.cardById.get(HERO_CARD)
  const code = card?.solution.replace(/\n$/, '') ?? ''
  const [typed, setTyped] = useState(() => (prefersReducedMotion() ? code.length : 0))

  useEffect(() => {
    if (prefersReducedMotion()) return
    // Type a character every ~55 ms, then hold the finished card for a few seconds and start over.
    const holdTicks = 70
    let tick = 0
    const timer = setInterval(() => {
      tick = (tick + 1) % (code.length + holdTicks)
      setTyped(Math.min(tick, code.length))
    }, 55)
    return () => clearInterval(timer)
  }, [code])

  if (!card) return null
  const done = typed >= code.length
  const tests = card.check === 'test' ? card.examples.length : 1
  return (
    <div className="l-mock" aria-hidden="true">
      <div className="l-mock-bar">
        <span className="l-dot" />
        <span className="l-dot" />
        <span className="l-dot" />
        <span className="l-mock-file">{t.mockFile}</span>
      </div>
      <div className="l-mock-body">
        <p className="l-mock-prompt">
          <Inline text={card.prompt} />
        </p>
        <pre className="code-block l-mock-code">
          <code>
            {highlightLines(code.slice(0, typed), 'js').map((line, i, all) => (
              <span key={i}>
                {line}
                {i < all.length - 1 ? '\n' : null}
              </span>
            ))}
            <span className={`l-caret${done ? ' l-caret-idle' : ''}`} />
          </code>
        </pre>
        <div className={`l-mock-result${done ? ' is-shown' : ''}`}>
          <span className="l-pass">✓ {t.mockPassed(tests)}</span>
          <span className="l-next">↻ {t.mockNext}</span>
        </div>
      </div>
    </div>
  )
}

type TryPhase = 'answer' | 'checking' | 'correct' | 'wrong' | 'revealed'

/** One real card per track to answer right on the page. Nothing is logged or scheduled. */
function TryCard({ remaining }: { remaining: number }) {
  const t = m.landing
  const cards = DEMO_CARDS.map((id) => course.cardById.get(id)).filter((c): c is DeckCard => !!c)
  const [index, setIndex] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [answer, setAnswer] = useState('')
  const [phase, setPhase] = useState<TryPhase>('answer')
  const [error, setError] = useState<string | undefined>()
  const card = cards[index]

  useEffect(() => {
    if (card?.language === 'python') preloadPython().catch(() => {})
  }, [card?.language])

  if (!card) return null

  const reset = (nextIndex = index) => {
    setIndex(nextIndex)
    setAttempt((a) => a + 1)
    setAnswer('')
    setPhase('answer')
    setError(undefined)
  }

  const submit = async () => {
    if (phase !== 'answer' || !answer.trim()) return
    setPhase('checking')
    const res = await checkAnswer(card, answer, checkMessages())
    setError(res.error)
    setPhase(res.correct ? 'correct' : 'wrong')
  }

  const track = course.trackById.get(card.track)
  return (
    <div className="l-demo">
      <div className="l-tabs" role="tablist" aria-label={t.tryTabsLabel}>
        {cards.map((c, i) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            className={`l-tab${i === index ? ' is-active' : ''}`}
            onClick={() => i !== index && reset(i)}
          >
            {course.trackById.get(c.track)?.title}
          </button>
        ))}
      </div>
      <div className="l-demo-card drill" role="tabpanel">
        <CardBrief card={card} />
        {phase === 'answer' || phase === 'checking' ? (
          <>
            <Editor
              key={`${card.id}:${attempt}`}
              language={card.language}
              onChange={setAnswer}
              onSubmit={submit}
              placeholder={answerPlaceholder(card.language)}
              ariaLabel={m.answerLabel}
              autoFocus={false}
            />
            <p className="muted small">{submitHint(card.language)}</p>
            <div className="actions">
              <button type="button" className="btn btn-primary" onClick={submit} disabled={phase === 'checking' || !answer.trim()}>
                {phase === 'checking' ? checkingLabel(card.language) : m.check}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setPhase('revealed')} disabled={phase === 'checking'}>
                {t.tryShowAnswer}
              </button>
            </div>
          </>
        ) : null}

        {phase === 'correct' ? (
          <div className="feedback feedback-right" role="status">
            <p className="feedback-title">{t.tryCorrect}</p>
            <CodeBlock code={answer} language={card.language} />
            <p>{t.tryCorrectMore(remaining)}</p>
            <div className="actions">
              <a className="btn btn-primary" href={href({ name: 'track', track: card.track })}>
                {track ? t.trackCta(track.title) : t.ctaStart}
              </a>
              <button type="button" className="btn btn-ghost" onClick={() => reset((index + 1) % cards.length)}>
                {m.next}
              </button>
            </div>
          </div>
        ) : null}

        {phase === 'wrong' || phase === 'revealed' ? (
          <div className={`feedback ${phase === 'wrong' ? 'feedback-wrong' : 'feedback-revealed'}`} role="status">
            {phase === 'wrong' ? <p className="feedback-title">{t.tryWrong}</p> : null}
            {error ? (
              <p className="error">
                {m.errorPrefix}: <code>{error}</code>
              </p>
            ) : null}
            {phase === 'wrong' ? (
              <AnswerDiff answer={answer} model={card.solution} />
            ) : (
              <>
                <p className="label">{m.modelAnswer}</p>
                <CodeBlock code={card.solution} language={card.language} />
              </>
            )}
            <div className="actions">
              <button type="button" className="btn btn-primary" onClick={() => reset()}>
                {t.tryAgain}
              </button>
            </div>
          </div>
        ) : null}
        <p className="muted small">{t.tryNote}</p>
      </div>
    </div>
  )
}
