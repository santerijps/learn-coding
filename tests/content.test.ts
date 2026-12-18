import { describe, expect, test } from 'bun:test'
import { Glob } from 'bun'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { courses } from '../src/content'
import type { DeckCard } from '../src/content/schema'
import { matches, normalize } from '../src/check/normalize'
import { cardTests } from '../src/check/cardTests'
import { ROUND_SIZE } from '../src/session/buildRound'
import { runJs, runPythonBatch, type RunResult } from './runners'

/**
 * Content checks: a broken card fails the build instead of reaching learners.
 * Every model answer must pass its own checker, and an empty answer must not.
 * Every language has the same lessons and cards, so progress carries over between them.
 */

const locales = Object.keys(courses) as (keyof typeof courses)[]

// Python cards run in one python3 process up front: model answer and empty answer for each.
const dailyCards = (l: (typeof locales)[number]) => courses[l].daily.flatMap((d) => d.exercises.map((e) => e.card))
const projectCards = (l: (typeof locales)[number]) => courses[l].projects.flatMap((p) => p.milestones.flatMap((ms) => (ms.card ? [ms.card] : [])))
const pythonCards = locales.flatMap((l) => [...courses[l].deck, ...courses[l].bonusDeck, ...dailyCards(l), ...projectCards(l)].filter((c): c is Extract<DeckCard, { check: 'test' }> => c.check === 'test' && c.language === 'python').map((c) => ({ l, c })))
const pythonRuns = runPythonBatch(
  pythonCards.flatMap(({ c }) => {
    const tests = cardTests(c, 'python')
    return [{ setup: c.setup, code: c.solution, tests }, { setup: c.setup, code: '', tests }]
  }),
)
const pythonResult = new Map<string, { solution: RunResult; empty: RunResult }>(
  pythonCards.map(({ l, c }, i) => [`${l}:${c.id}`, { solution: pythonRuns[2 * i]!, empty: pythonRuns[2 * i + 1]! }]),
)

async function run(locale: string, card: Extract<DeckCard, { check: 'test' }>, which: 'solution' | 'empty'): Promise<RunResult> {
  if (card.language === 'python') return pythonResult.get(`${locale}:${card.id}`)![which]
  return runJs(card.setup, which === 'solution' ? card.solution : '', cardTests(card, card.language))
}

describe('languages', () => {
  test('every language has the same tracks, lessons and cards in the same order', () => {
    const shape = (l: (typeof locales)[number]) =>
      courses[l].tracks.map((t) => ({
        track: t.id,
        language: t.language,
        lessons: t.lessons.map((lesson) => ({
          id: lesson.id,
          cards: lesson.cards.map((c) => `${c.id}:${c.check}`),
          bonus: lesson.bonus.map((c) => `${c.id}:${c.check}`),
          exercises: lesson.exercises.map((e) => e.type),
        })),
      }))
    for (const l of locales) expect(shape(l)).toEqual(shape('fi'))
  })

  test('every language has the same projects and milestones', () => {
    const shape = (l: (typeof locales)[number]) =>
      courses[l].projects.map((p) => ({
        track: p.track,
        id: p.id,
        requires: p.requires,
        helpers: p.helpers.length,
        milestones: p.milestones.map((ms) => `${ms.id}:${ms.card?.check ?? '-'}:${ms.input.length}:${ms.checklist.length}`),
      }))
    for (const l of locales) expect(shape(l)).toEqual(shape('fi'))
  })

  test('every language has the same daily exercises', () => {
    const shape = (l: (typeof locales)[number]) =>
      courses[l].daily.map((d) => ({ track: d.track, date: d.date, exercises: d.exercises.map((e) => `${e.card.id}:${e.requires}`) }))
    for (const l of locales) expect(shape(l)).toEqual(shape('fi'))
  })
})

for (const locale of locales) {
  const course = courses[locale]

  describe(`${locale}: course structure`, () => {
    test('every lesson file is listed in its track index', () => {
      for (const track of course.tracks) {
        const files = [...new Glob('*.yaml').scanSync(`src/content/${locale}/${track.id}`)]
        expect([track.id, track.lessons.length]).toEqual([track.id, files.length])
      }
    })

    test('every lesson has enough cards for a full round', () => {
      for (const track of course.tracks) {
        for (const lesson of track.lessons) expect([lesson.id, lesson.cards.length >= ROUND_SIZE]).toEqual([lesson.id, true])
      }
    })

    test('every programming lesson has at least 5 bonus exercises', () => {
      for (const track of course.tracks) {
        if (track.language === 'shell') continue
        for (const lesson of track.lessons) expect([lesson.id, lesson.bonus.length >= 5]).toEqual([lesson.id, true])
      }
    })

    test('lesson and card ids are prefixed with their track', () => {
      for (const track of course.tracks) {
        for (const lesson of track.lessons) {
          expect(lesson.id.startsWith(`${track.id}-`)).toBe(true)
          for (const card of [...lesson.cards, ...lesson.bonus]) expect([card.id, card.id.startsWith(`${track.id}-`)]).toEqual([card.id, true])
        }
      }
    })
  })

  for (const track of course.tracks) {
    for (const lesson of track.lessons) {
      describe(`${locale}: ${lesson.id}`, () => {
        for (const card of [...lesson.cards, ...lesson.bonus]) {
          if (card.check === 'test') {
            const deckCard = (course.cardById.get(card.id) ?? course.bonusById.get(card.id)) as Extract<DeckCard, { check: 'test' }>
            test(`${card.id}: model answer passes`, async () => {
              const r = await run(locale, deckCard, 'solution')
              expect(r).toEqual({ ok: true, results: cardTests(deckCard, deckCard.language).map(() => true) })
            })
            test(`${card.id}: empty answer fails`, async () => {
              const r = await run(locale, deckCard, 'empty')
              expect(r.ok && r.results.every(Boolean)).toBe(false)
            })
          } else if (card.check === 'choice') {
            test(`${card.id}: options are distinct and the answer is one of them`, () => {
              expect(new Set(card.options).size).toBe(card.options.length)
              expect(card.options[card.answer]).toBe(card.solution)
            })
          } else {
            test(`${card.id}: accepted answers are distinct`, () => {
              const language = card.language ?? track.language
              const all = [card.solution, ...card.accepted].map((s) => normalize(s, language))
              expect(new Set(all).size).toBe(all.length)
              expect(matches(card.solution, [card.solution], language)).toBe(true)
            })
          }
        }

        lesson.exercises.forEach((ex, i) => {
          test(`exercise ${i + 1} (${ex.type}) is well-formed`, () => {
            if (ex.type === 'choice') {
              expect(ex.answer).toBeLessThan(ex.options.length)
              expect(new Set(ex.options).size).toBe(ex.options.length)
            }
            if (ex.type === 'blank') {
              expect(ex.code.split('___').length - 1).toBe(ex.blanks.length)
            }
            if (ex.type === 'bug') {
              expect(ex.bugLine).toBeLessThanOrEqual(ex.code.replace(/\n$/, '').split('\n').length)
            }
          })
        })
      })
    }
  }

  describe(`${locale}: daily exercises`, () => {
    for (const card of dailyCards(locale)) {
      if (card.check !== 'test') continue
      test(`${card.id}: model answer passes`, async () => {
        const r = await run(locale, card, 'solution')
        expect(r).toEqual({ ok: true, results: cardTests(card, card.language).map(() => true) })
      })
      test(`${card.id}: empty answer fails`, async () => {
        const r = await run(locale, card, 'empty')
        expect(r.ok && r.results.every(Boolean)).toBe(false)
      })
    }
  })
}

/** Replaces Math.random with a seeded generator, so a project's shuffled output is the same on every run. */
const SEEDED_RANDOM = 'let s = 1;\nMath.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };\n'
/** Trailing spaces don't show in a terminal (and editors strip them), so outputs are compared without them. */
const lines = (s: string) => s.trimEnd().split('\n').map((l) => l.trimEnd())

for (const locale of locales) {
  const course = courses[locale]

  test(`${locale}: every project file is listed in its index`, () => {
    const files = [...new Glob('*/*.yaml').scanSync(`src/content/${locale}/projects`)]
    for (const track of course.tracks) {
      const count = files.filter((f) => f.startsWith(`${track.id}/`) || f.startsWith(`${track.id}\\`)).length
      expect([track.id, course.projects.filter((p) => p.track === track.id).length]).toEqual([track.id, count])
    }
  })

  for (const project of course.projects) {
    describe(`${locale}: ${project.id}`, () => {
      for (const ms of project.milestones) {
        if (ms.card) {
          const card = ms.card
          test(`${ms.id}: model answer passes`, async () => {
            const r = await run(locale, card, 'solution')
            expect(r).toEqual({ ok: true, results: cardTests(card, card.language).map(() => true) })
          })
          test(`${ms.id}: empty answer fails`, async () => {
            const r = await run(locale, card, 'empty')
            expect(r.ok && r.results.every(Boolean)).toBe(false)
          })
          test(`${ms.id}: the model answer is in the project file`, () => {
            expect(ms.file.includes(card.solution)).toBe(true)
          })
        }
        if (ms.output !== undefined) {
          test(`${ms.id}: the project file runs and prints the expected output`, () => {
            const dir = mkdtempSync(join(tmpdir(), 'project-'))
            writeFileSync(join(dir, project.file), ms.file)
            for (const h of project.helpers) writeFileSync(join(dir, h.name), h.code)
            writeFileSync(join(dir, 'seed.mjs'), SEEDED_RANDOM)
            const proc = Bun.spawnSync([process.execPath, '--preload', './seed.mjs', project.file], {
              cwd: dir,
              stdin: Buffer.from(ms.input.map((i) => `${i}\n`).join('')),
              timeout: 10_000,
            })
            expect(proc.stderr.toString()).toBe('')
            expect(lines(proc.stdout.toString())).toEqual(lines(ms.output!))
          })
        }
      }
    })
  }
}
