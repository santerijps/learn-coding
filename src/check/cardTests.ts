import type { AnswerLanguage, Card, Example } from '../content/schema'

type TestCard = Extract<Card, { check: 'test' }>

/** The statements before an example's last line, and that last line (the expression to check). */
function splitExample(code: string): { body: string; last: string } {
  const lines = code.trimEnd().split('\n')
  const last = lines.pop()!.trim().replace(/;$/, '')
  return { body: lines.join('\n'), last }
}

function jsExample(e: Example): string {
  const { body, last } = splitExample(e.code)
  const value = body ? `(async () => { ${body}\n return (${last}); })()` : `(async () => (${last}))()`
  if ('throws' in e) {
    return `await (async () => { try { await ${value}; return false; } catch (e) { return !!e && e.message === ${JSON.stringify(e.throws)}; } })()`
  }
  return `__eq(await ${value}, (${e.result}))`
}

function pyExample(e: Example): string {
  const src = JSON.stringify(e.code.trimEnd())
  if ('throws' in e) return `__raises(lambda: __ex(${src}), Exception, ${JSON.stringify(e.throws)})`
  return e.code.includes('\n') ? `__eq(__ex(${src}), (${e.result}))` : `__eq((${e.code}), (${e.result}))`
}

/**
 * Every expression a test card's answer must pass: its examples, its expected output and its
 * hidden tests, in that order. The app and the content tests both check with this.
 */
export function cardTests(card: TestCard, language: AnswerLanguage): string[] {
  const j = JSON.stringify
  const py = language === 'python'
  const examples = card.examples.map(py ? pyExample : jsExample)
  const output =
    card.output === undefined ? [] : [py ? `"\\n".join(__logs) == ${j(card.output.trimEnd())}` : `__logs.join("\\n") === ${j(card.output.trimEnd())}`]
  return [...examples, ...output, ...card.tests]
}
