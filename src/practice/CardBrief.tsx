import type { DeckCard, Example } from '../content/schema'
import { m } from '../i18n'
import { CodeBlock } from '../ui/CodeBlock'
import { codeLanguage, highlightLines, type CodeLanguage } from '../ui/highlight'
import { Inline, Markdown } from '../ui/Markdown'

/**
 * What a card asks for: the prompt, the logic step by step, the code the learner is given, test
 * cases with their expected results and the expected output. Shared by practice and the challenge.
 */
export function CardBrief({ card }: { card: DeckCard }) {
  const test = card.check === 'test' ? card : undefined
  return (
    <>
      {card.check === 'choice' && card.given ? (
        <div className="given-text">
          <Markdown source={card.given} />
        </div>
      ) : null}
      <h2 className="drill-prompt">
        <Inline text={card.prompt} />
      </h2>
      {card.steps?.length ? (
        <div className="steps">
          <p className="label">{m.stepsLabel}</p>
          <Steps steps={card.steps} />
        </div>
      ) : null}
      {card.check === 'choice' && card.code ? (
        <CodeBlock code={card.code} language={card.codeLanguage ?? codeLanguage(card.language)} />
      ) : null}
      {test?.setup.trim() ? (
        <div className="given">
          <p className="label">{m.givenCode}</p>
          <CodeBlock code={test.setup} language={card.language} />
        </div>
      ) : null}
      {test?.examples.length ? (
        <div className="examples">
          <p className="label">{m.examplesLabel}</p>
          <div className="examples-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">{m.exampleCode}</th>
                  <th scope="col">{m.exampleResult}</th>
                </tr>
              </thead>
              <tbody>
                {test.examples.map((e, i) => (
                  <ExampleRow key={i} example={e} language={card.language} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
      {test?.output !== undefined ? (
        <div className="given">
          <p className="label">{m.expectedOutput}</p>
          <CodeBlock code={test.output.trimEnd() || ' '} language="plain" />
        </div>
      ) : null}
    </>
  )
}

/** Top-level steps are numbered; a nested list holds the sub-steps of the step before it. */
function Steps({ steps }: { steps: NonNullable<DeckCard['steps']> }) {
  const items: { text: string; sub: string[] }[] = []
  for (const s of steps) {
    if (typeof s === 'string') items.push({ text: s, sub: [] })
    else items[items.length - 1]?.sub.push(...s)
  }
  return (
    <ol>
      {items.map((it, i) => (
        <li key={i}>
          <Inline text={it.text} />
          {it.sub.length ? (
            <ul>
              {it.sub.map((s, j) => (
                <li key={j}>
                  <Inline text={s} />
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  )
}

function Code({ code, language }: { code: string; language: CodeLanguage }) {
  const lines = highlightLines(code.trimEnd(), language)
  return (
    <code className="example-code">
      {lines.map((line, i) => (
        <span key={i} className="code-line">
          {line}
          {i < lines.length - 1 ? '\n' : null}
        </span>
      ))}
    </code>
  )
}

function ExampleRow({ example, language }: { example: Example; language: CodeLanguage }) {
  return (
    <tr>
      <td>
        <Code code={example.code} language={language} />
      </td>
      <td>
        {'throws' in example ? (
          <>
            {language === 'python' ? m.exampleRaises : m.exampleThrows} <code>{example.throws}</code>
          </>
        ) : (
          <Code code={example.result} language={language} />
        )}
      </td>
    </tr>
  )
}
