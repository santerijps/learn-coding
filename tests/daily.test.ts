import { describe, expect, test } from 'bun:test'
import { courses } from '../src/content'
import { buildDaily, dailyFor, type DailyDay } from '../src/content/daily'
import { dailyStatus } from '../src/session/daily'
import { emptyProgress, solveDaily } from '../src/storage/progress'
import { toYaml } from '../scripts/daily/yaml'
import { firstBundledMonth, type RawDay } from '../scripts/daily/files'
import { checkDays, generateDay, pickLessons, runChecked, toCard, toDays, type Generated, type Model } from '../scripts/daily/generate'

const tracks = courses.en.tracks

/** A valid generated exercise: `double(n)` in both languages. */
const card = (name: string, solution: string) => ({
  prompt: `Write a function \`${name}(n)\` that returns \`n\` doubled.`,
  steps: [],
  hint: '',
  setup: '',
  examples: [
    { code: `${name}(2)`, result: '4', throws: '' },
    { code: `${name}(0)`, result: '0', throws: '' },
  ],
  output: '',
  tests: [],
  solution,
})
const good: Generated = {
  exercises: [0, 1].map(() => ({
    fi: card('tuplaa', 'function tuplaa(n) {\n  return n * 2;\n}'),
    en: card('double', 'function double(n) {\n  return n * 2;\n}'),
  })),
}
const rawDay = (date: string, requires = 'js-funktiot'): RawDay => toDays('js', date, [requires, requires], good).en

describe('daily content', () => {
  test('buildDaily sorts days and attaches the required lesson', () => {
    const days = buildDaily([{ track: 'js', months: [[rawDay('2027-01-02'), rawDay('2027-01-01')]] }], tracks)
    expect(days.map((d) => d.date)).toEqual(['2027-01-01', '2027-01-02'])
    expect(days[0]!.exercises[0]!.card).toMatchObject({ id: 'js-daily-2027-01-01-1', lessonId: 'js-funktiot', track: 'js', language: 'js' })
  })

  test('buildDaily rejects wrong ids, unknown lessons and duplicate dates', () => {
    const wrongId = rawDay('2027-01-01')
    wrongId.exercises[1]!.card.id = 'js-daily-2027-01-01-5'
    expect(() => buildDaily([{ track: 'js', months: [[wrongId]] }], tracks)).toThrow('id must be')
    expect(() => buildDaily([{ track: 'js', months: [[rawDay('2027-01-01', 'js-nope')]] }], tracks)).toThrow('unknown lesson')
    expect(() => buildDaily([{ track: 'js', months: [[rawDay('2027-01-01')], [rawDay('2027-01-01')]] }], tracks)).toThrow('duplicate date')
  })

  test('dailyFor shows today, or the latest earlier day when today is missing', () => {
    const days = buildDaily([{ track: 'js', months: [[rawDay('2027-01-01'), rawDay('2027-01-03')]] }], tracks)
    expect(dailyFor(days, 'js', '2027-01-03')?.date).toBe('2027-01-03')
    expect(dailyFor(days, 'js', '2027-01-02')?.date).toBe('2027-01-01')
    expect(dailyFor(days, 'js', '2026-12-31')).toBeUndefined()
    expect(dailyFor(days, 'py', '2027-01-03')).toBeUndefined()
  })

  test('an exercise unlocks with its lesson and records when it is solved', () => {
    const days: DailyDay[] = buildDaily([{ track: 'js', months: [[rawDay('2027-01-01')]] }], tracks)
    const now = new Date(2027, 0, 1, 12)
    const p = emptyProgress()
    expect(dailyStatus(days, 'js', p, now)!.items.map((i) => i.unlocked)).toEqual([false, false])
    const done = { ...p, lessons: { 'js-funktiot': '2026-12-01T00:00:00Z' }, daily: solveDaily(p.daily, '2027-01-01', 'js-daily-2027-01-01-1') }
    const status = dailyStatus(days, 'js', done, now)!
    expect(status.isToday).toBe(true)
    expect(status.items.map((i) => [i.unlocked, i.solved])).toEqual([
      [true, true],
      [true, false],
    ])
    expect(dailyStatus(days, 'js', done, new Date(2027, 0, 2, 12))!.isToday).toBe(false)
  })

  test('solving the same exercise twice records it once', () => {
    const once = solveDaily({}, '2027-01-01', 'a')
    expect(solveDaily(once, '2027-01-01', 'a')).toBe(once)
  })
})

describe('daily generator', () => {
  test('the YAML writer round-trips, with code as block scalars', () => {
    const value = [{ date: '2027-01-01', n: 2, ok: true, list: ['a: b', "it's", 'null', '"x"'], code: 'if (a) {\n  b;\n}\n', last: 'x\ny', empty: [] }]
    const yaml = toYaml(value)
    expect(yaml).toContain("code: |\n    if (a) {\n      b;\n    }\n")
    expect(Bun.YAML.parse(yaml)).toEqual(value)
  })

  test('toCard leaves out empty fields and keeps throws only when set', () => {
    const c = toCard('js-daily-2027-01-01-1', { ...card('f', 'x'), examples: [{ code: 'f()', result: '', throws: 'nope' }] })
    expect(c).toEqual({ id: 'js-daily-2027-01-01-1', prompt: card('f', '').prompt, check: 'test', examples: [{ code: 'f()', throws: 'nope' }], solution: 'x\n' })
  })

  test('pickLessons rotates through basic and combining lessons', () => {
    const js = courses.fi.trackById.get('js')!.lessons.map((l) => l.id)
    const picks = Array.from({ length: 40 }, (_, i) => pickLessons('js', `2027-01-${String((i % 28) + 1).padStart(2, '0')}`))
    for (const [basic, advanced] of picks) expect(js.indexOf(basic!)).toBeLessThan(js.indexOf(advanced!))
    expect(new Set(picks.map((p) => p.join())).size).toBeGreaterThan(10)
  })

  test('the bundle keeps about a month of past days', () => {
    expect(firstBundledMonth('2027-03-15')).toBe('2027-02')
    expect(firstBundledMonth('2027-01-31')).toBe('2026-12')
  })

  test('a worker check stops code that never ends', async () => {
    expect(await runChecked('while (true) {}', 300)).toEqual({ ok: false, error: 'timed out after 300 ms' })
    expect(await runChecked('return [true]')).toEqual({ ok: true, results: [true] })
  })

  test('checkDays reports failing answers, tests an empty answer passes, and language mismatches', async () => {
    expect(await checkDays('js', toDays('js', '2027-01-01', pickLessons('js', '2027-01-01'), good))).toEqual([])
    const bad: Generated = structuredClone(good)
    bad.exercises[0]!.en.solution = 'function double(n) {\n  return n + 2;\n}'
    bad.exercises[1]!.fi.examples = [{ code: 'true', result: 'true', throws: '' }]
    const problems = await checkDays('js', toDays('js', '2027-01-01', pickLessons('js', '2027-01-01'), bad))
    expect(problems.some((p) => p.startsWith('Exercise 1 (en): the model answer fails'))).toBe(true)
    expect(problems.some((p) => p.startsWith('Exercise 2 (fi): an empty answer passes'))).toBe(true)
    expect(problems).toContain('Exercise 2: the Finnish and English versions have a different number of examples.')
  })

  test('generateDay sends the problems back and accepts the fix', async () => {
    const broken: Generated = structuredClone(good)
    broken.exercises[0]!.fi.solution = 'function tuplaa(n) {\n  return n;\n}'
    const replies = [{ output: null, content: [], problem: 'The request was declined.' }, { output: broken, content: 'first' }, { output: good, content: 'second' }]
    const seen: number[] = []
    const model: Model = async (_system, messages) => {
      seen.push(messages.length)
      return replies.shift()!
    }
    const result = await generateDay(model, 'js', '2027-01-01', [])
    expect(result.ok).toBe(true)
    // A reply without output is retried from the start; a failing one gets the problems as a new message.
    expect(seen).toEqual([1, 1, 3])
  })

  test('generateDay gives up after the last attempt', async () => {
    const result = await generateDay(async () => ({ output: null, content: [] }), 'js', '2027-01-01', [])
    expect(result).toEqual({ ok: false, problems: ['The reply did not match the output format.'] })
  })
})
