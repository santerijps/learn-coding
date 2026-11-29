import { describe, expect, test } from 'bun:test'
import { cardTests } from '../src/check/cardTests'
import { cardSchema, type Card } from '../src/content/schema'
import { runJs, runPythonBatch } from './runners'

const card = (raw: object) => cardSchema.parse({ id: 'x', prompt: 'p', solution: 's', check: 'test', ...raw }) as Extract<Card, { check: 'test' }>

describe('card examples (JavaScript)', () => {
  const run = async (raw: object, code: string) => {
    const c = card(raw)
    return runJs(c.setup, code, cardTests(c, 'js'))
  }

  test('compares arrays and objects by value', async () => {
    const c = { examples: [{ code: 'f()', result: '[1, { a: 2 }]' }] }
    expect(await run(c, 'const f = () => [1, { a: 2 }];')).toEqual({ ok: true, results: [true] })
    expect(await run(c, 'const f = () => [1, { a: 3 }];')).toEqual({ ok: true, results: [false] })
    expect(await run(c, 'const f = () => [1, { a: 2, b: 0 }];')).toEqual({ ok: true, results: [false] })
  })

  test('runs multi-line examples and checks the last line', async () => {
    const c = { examples: [{ code: 'const c = new Counter();\nc.add();\nc.n', result: '1' }] }
    expect(await run(c, 'class Counter { n = 0; add() { this.n++; } }')).toEqual({ ok: true, results: [true] })
  })

  test('checks thrown error messages', async () => {
    const c = { examples: [{ code: 'f()', throws: 'boom' }] }
    expect(await run(c, 'const f = () => { throw new Error("boom"); };')).toEqual({ ok: true, results: [true] })
    expect(await run(c, 'const f = () => { throw new Error("other"); };')).toEqual({ ok: true, results: [false] })
    expect(await run(c, 'const f = () => 1;')).toEqual({ ok: true, results: [false] })
  })

  test('awaits promises and checks exact output', async () => {
    const c = { examples: [{ code: 'await f()', result: '2' }], output: 'a\nb\n' }
    expect(await run(c, 'const f = async () => 2; console.log("a"); console.log("b");')).toEqual({ ok: true, results: [true, true] })
    expect(await run(c, 'const f = async () => 2; console.log("a");')).toEqual({ ok: true, results: [true, false] })
  })
})

describe('card examples (Python)', () => {
  const run = (raw: object, code: string) => {
    const c = card(raw)
    return runPythonBatch([{ setup: c.setup, code, tests: cardTests(c, 'python') }])[0]
  }

  test('True, False and None must match exactly', () => {
    const c = { examples: [{ code: 'f()', result: 'True' }] }
    expect(run(c, 'def f():\n    return True')).toEqual({ ok: true, results: [true] })
    expect(run(c, 'def f():\n    return 1')).toEqual({ ok: true, results: [false] })
  })

  test('runs multi-line examples, raised errors and output', () => {
    const c = {
      examples: [
        { code: 'c = Counter()\nc.add()\nc.n', result: '1' },
        { code: 'Counter().fail()', throws: 'nope' },
      ],
      output: 'hi',
    }
    const code = 'class Counter:\n    n = 0\n    def add(self):\n        self.n += 1\n    def fail(self):\n        raise ValueError("nope")\nprint("hi")'
    expect(run(c, code)).toEqual({ ok: true, results: [true, true, true] })
  })
})
