import { useEffect, useMemo } from 'react'
import type { Card, DeckCard } from '../content/schema'
import { shuffle } from '../session/shuffle'
import { m } from '../i18n'
import { CodeBlock } from '../ui/CodeBlock'
import { Inline, Markdown } from '../ui/Markdown'
import type { CodeLanguage } from '../ui/highlight'

export type ChoiceDeckCard = Extract<DeckCard, { check: 'choice' }>

/**
 * The options of a multiple-choice card, in a fresh random order each time the card is shown so the
 * learner can't remember "it was the third one". Number keys 1–9 pick an option.
 *
 * `picked` is the text of the learner's choice; once set, the options lock and show which was right.
 */
export function ChoiceOptions({
  card,
  picked,
  onPick,
  disabled = false,
}: {
  card: ChoiceDeckCard
  picked: string | undefined
  onPick: (option: string) => void
  disabled?: boolean
}) {
  const options = useMemo(() => shuffle(card.options), [card])
  const locked = picked !== undefined || disabled

  useEffect(() => {
    if (locked) return
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return
      const n = Number(e.key)
      if (Number.isInteger(n) && n >= 1 && n <= options.length) {
        e.preventDefault()
        onPick(options[n - 1]!)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [locked, options, onPick])

  return (
    <div className="choices" role="group" aria-label={m.choiceGroupLabel}>
      {options.map((option, i) => {
        const isAnswer = option === card.solution
        const state = picked === undefined ? '' : isAnswer ? 'right' : option === picked ? 'wrong' : ''
        return (
          <button key={option} className={`choice ${state}`} disabled={locked} onClick={() => onPick(option)}>
            <span className="choice-key" aria-hidden="true">
              {i + 1}
            </span>
            <Inline text={option} />
          </button>
        )
      })}
    </div>
  )
}

/** A card's model answer as the cheat sheet and the challenge summary show it. */
export function ModelAnswer({ card, language }: { card: { check: string; solution: string }; language: CodeLanguage }) {
  if (card.check === 'choice') {
    return (
      <p className="model-choice">
        <Inline text={card.solution} />
      </p>
    )
  }
  return <CodeBlock code={card.solution} language={language} />
}

/**
 * A card's question in a list (cheat sheet, challenge summary). For a choice card that includes the
 * facts and the code it is about, since “What follows?” means nothing on its own.
 */
export function CardQuestion({ card, language }: { card: Card | DeckCard; language: CodeLanguage }) {
  if (card.check !== 'choice') return <Inline text={card.prompt} />
  return (
    <>
      {card.given ? (
        <div className="sheet-given">
          <Markdown source={card.given} />
        </div>
      ) : null}
      <Inline text={card.prompt} />
      {card.code ? <CodeBlock code={card.code} language={card.codeLanguage ?? language} /> : null}
    </>
  )
}
