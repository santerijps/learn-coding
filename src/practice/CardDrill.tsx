import { useEffect, useRef, useState } from 'react'
import type { DeckCard } from '../content/schema'
import { checkAnswer } from '../check/check'
import { sameCode } from '../check/normalize'
import { preloadPython } from '../check/python'
import { logAttempt } from '../storage/progress'
import { answerPlaceholder, checkingLabel, checkMessages, submitHint } from './answerUi'
import { m } from '../i18n'
import { Editor } from '../ui/Editor'
import { CodeBlock } from '../ui/CodeBlock'
import { AnswerDiff } from '../ui/AnswerDiff'
import { Inline } from '../ui/Markdown'
import { CardBrief } from './CardBrief'
import { ChoiceOptions, type ChoiceDeckCard } from './ChoiceOptions'
import { Markdown } from '../ui/Markdown'
import { codeLanguage } from '../ui/highlight'

export type DrillResult = {
  correct: boolean
  usedHint: boolean
  ms: number
  /** The learner said the checker was wrong. Graded as an ordinary correct answer. */
  override: boolean
}

type Phase = 'answer' | 'checking' | 'correct' | 'retype' | 'retyped'

type DrillProps<C extends DeckCard = DeckCard> = {
  card: C
  isNew: boolean
  /** Where the card is practiced. Bonus and daily exercises are logged as such and aren't scheduled for review. */
  mode?: 'practice' | 'bonus' | 'daily'
  onFinish: (r: DrillResult) => void
}

/** One rapid-fire card: a code card is typed from memory, a choice card is answered by picking an option. */
export function CardDrill(props: DrillProps) {
  const { card } = props
  return card.check === 'choice' ? <ChoiceDrill {...props} card={card} /> : <CodeDrill {...props} />
}

/**
 * A multiple-choice card. The options come in a new order each time, and the explanation is shown
 * after every answer, right or wrong, since the reasoning is the point of these cards.
 */
function ChoiceDrill({ card, isNew, mode = 'practice', onFinish }: DrillProps<ChoiceDeckCard>) {
  const [picked, setPicked] = useState<string | undefined>()
  const [usedHint, setUsedHint] = useState(false)
  const [gaveUp, setGaveUp] = useState(false)
  const startedAt = useRef(performance.now())
  const answerMs = useRef(0)

  const answer = (option: string | undefined) => {
    if (picked !== undefined || gaveUp) return
    answerMs.current = performance.now() - startedAt.current
    const correct = option === card.solution
    logAttempt({
      cardId: card.id,
      answer: option ?? '',
      correct,
      ms: Math.round(answerMs.current),
      usedHint,
      override: false,
      mode,
      at: new Date().toISOString(),
    })
    if (option === undefined) setGaveUp(true)
    setPicked(option ?? '')
  }

  const resolved = picked !== undefined
  const correct = picked === card.solution
  return (
    <div className="drill">
      <p className="eyebrow">
        {card.lessonTitle}
        {isNew ? <span className="badge badge-new">{m.newCard}</span> : null}
      </p>
      <CardBrief card={card} />
      <ChoiceOptions card={card} picked={picked} onPick={answer} />
      {!resolved ? (
        <>
          <p className="muted small">{m.choiceKeysHint}</p>
          {usedHint && card.hint ? (
            <p className="hint">
              💡 <Inline text={card.hint} />
            </p>
          ) : null}
          <div className="actions">
            {card.hint && !usedHint ? (
              <button className="btn btn-ghost" onClick={() => setUsedHint(true)}>
                {m.hint}
              </button>
            ) : null}
            <button className="btn btn-ghost" onClick={() => answer(undefined)}>
              {m.choiceGiveUp}
            </button>
          </div>
        </>
      ) : (
        <div className={`feedback ${correct ? 'feedback-right' : 'feedback-wrong'}`} role="status">
          <p className="feedback-title">{correct ? m.correct : gaveUp ? m.choiceShowAnswer : m.choiceWrong}</p>
          <Markdown source={card.explanation} codeFallback={card.codeLanguage ?? codeLanguage(card.language)} />
          <button className="btn btn-primary" onClick={() => onFinish({ correct, usedHint, ms: answerMs.current, override: false })} autoFocus>
            {m.continue}
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * A code card: type the answer from memory. On a miss the model answer is shown and must be
 * typed out once before moving on, since writing it is what builds recall.
 */
function CodeDrill({ card, isNew, mode = 'practice', onFinish }: DrillProps) {
  const [phase, setPhase] = useState<Phase>('answer')
  const [answer, setAnswer] = useState('')
  const [retype, setRetype] = useState('')
  const [retypeWrong, setRetypeWrong] = useState(false)
  const [busy, setBusy] = useState(false)
  const [usedHint, setUsedHint] = useState(false)
  const [error, setError] = useState<string | undefined>()
  const startedAt = useRef(performance.now())
  const answerMs = useRef(0)

  // Start downloading the Python runtime while the learner types, so the first check is fast.
  useEffect(() => {
    if (card.language === 'python') preloadPython().catch(() => {})
  }, [card.language])

  const record = (correct: boolean, override = false, err?: string) =>
    logAttempt({
      cardId: card.id,
      answer,
      correct,
      ms: Math.round(answerMs.current),
      usedHint,
      override,
      error: err,
      mode,
      at: new Date().toISOString(),
    })

  const submitAnswer = async () => {
    if (phase !== 'answer' || !answer.trim()) return
    answerMs.current = performance.now() - startedAt.current
    setPhase('checking')
    const res = await checkAnswer(card, answer, checkMessages())
    record(res.correct, false, res.error)
    setError(res.error)
    setPhase(res.correct ? 'correct' : 'retype')
  }

  const giveUp = () => {
    answerMs.current = performance.now() - startedAt.current
    record(false)
    setPhase('retype')
  }

  const submitRetype = async () => {
    if (phase !== 'retype' || !retype.trim() || busy) return
    setBusy(true)
    const res = await checkAnswer(card, retype, checkMessages())
    setBusy(false)
    if (res.correct) setPhase('retyped')
    else setRetypeWrong(true)
  }

  const finish = (override = false) => {
    if (override) record(true, true)
    onFinish({ correct: phase === 'correct' || override, usedHint, ms: answerMs.current, override })
  }

  const hint = submitHint(card.language)

  return (
    <div className="drill">
      <p className="eyebrow">
        {card.lessonTitle}
        {isNew ? <span className="badge badge-new">{m.newCard}</span> : null}
      </p>
      <CardBrief card={card} />

      {phase === 'answer' || phase === 'checking' ? (
        <>
          <Editor
            key="answer"
            language={card.language}
            onChange={setAnswer}
            onSubmit={submitAnswer}
            placeholder={answerPlaceholder(card.language)}
            ariaLabel={m.answerLabel}
          />
          <p className="muted small">{hint}</p>
          {usedHint && card.hint ? (
            <p className="hint">
              💡 <Inline text={card.hint} />
            </p>
          ) : null}
          <div className="actions">
            <button className="btn btn-primary" onClick={submitAnswer} disabled={phase === 'checking' || !answer.trim()}>
              {phase === 'checking' ? checkingLabel(card.language) : m.check}
            </button>
            {card.hint && !usedHint ? (
              <button className="btn btn-ghost" onClick={() => setUsedHint(true)}>
                {m.hint}
              </button>
            ) : null}
            <button className="btn btn-ghost" onClick={giveUp} disabled={phase === 'checking'}>
              {m.giveUp}
            </button>
          </div>
        </>
      ) : null}

      {phase === 'correct' ? (
        <div className="feedback feedback-right" role="status">
          <p className="feedback-title">{m.correct}</p>
          {/* The learner's own code, and the model answer too when it was written differently. */}
          <p className="label">{m.answerLabel}</p>
          <CodeBlock code={answer} language={card.language} />
          {sameCode(answer, card.solution, card.language) ? (
            <p className="muted small">{m.sameAsModel}</p>
          ) : (
            <>
              <p className="label">{m.modelAnswerAlt}</p>
              <CodeBlock code={card.solution} language={card.language} />
            </>
          )}
          <button className="btn btn-primary" onClick={() => finish()} autoFocus>
            {m.continue}
          </button>
        </div>
      ) : null}

      {phase === 'retype' ? (
        <div className="feedback feedback-wrong" role="status">
          <p className="feedback-title">{m.wrongRetype}</p>
          {error ? (
            <p className="error">
              {m.errorPrefix}: <code>{error}</code>
            </p>
          ) : null}
          {answer.trim() ? (
            <AnswerDiff answer={answer} model={card.solution} />
          ) : (
            <>
              <p className="label">{m.modelAnswer}</p>
              <CodeBlock code={card.solution} language={card.language} />
            </>
          )}
          <Editor
            key="retype"
            language={card.language}
            onChange={(v) => {
              setRetype(v)
              setRetypeWrong(false)
            }}
            onSubmit={submitRetype}
            placeholder={m.retypePlaceholder}
            ariaLabel={m.retypePlaceholder}
          />
          <p className="muted small">{hint}</p>
          {retypeWrong ? <p className="error">{m.retypeWrong}</p> : null}
          <div className="actions">
            <button className="btn btn-primary" onClick={submitRetype} disabled={!retype.trim() || busy}>
              {busy ? checkingLabel(card.language) : m.check}
            </button>
            {answer.trim() ? (
              <button className="btn btn-link" onClick={() => finish(true)}>
                {m.overrideRight}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {phase === 'retyped' ? (
        <div className="feedback feedback-revealed" role="status">
          <p className="feedback-title">{mode === 'practice' ? m.retypeDone : m.retypeDoneBonus}</p>
          <button className="btn btn-primary" onClick={() => finish()} autoFocus>
            {m.continue}
          </button>
        </div>
      ) : null}
    </div>
  )
}
