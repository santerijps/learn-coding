import { z } from 'zod'
import { Glob } from 'bun'
import { courses } from '../../src/content'
import { buildDaily, dailyCardId, DAILY_PER_DAY } from '../../src/content/daily'
import type { DeckCard, TrackId } from '../../src/content/schema'
import { buildProgram } from '../../src/check/program'
import { cardTests } from '../../src/check/cardTests'
import { LOCALES, type Locale, type RawDay } from './files'

// ---------- What the model returns ----------

/**
 * Every field is required (empty string or list when unused), so the JSON schema stays simple for
 * structured outputs. toCard drops the empty ones.
 */
const generatedCard = z.object({
  prompt: z.string(),
  /** A nested list holds the sub-steps of the step before it, e.g. what to do inside a loop. */
  steps: z.array(z.union([z.string(), z.array(z.string())])),
  hint: z.string(),
  setup: z.string(),
  examples: z.array(z.object({ code: z.string(), result: z.string(), throws: z.string() })),
  output: z.string(),
  tests: z.array(z.string()),
  solution: z.string(),
})

export const generatedSchema = z.object({
  exercises: z.array(z.object({ fi: generatedCard, en: generatedCard })),
})

export type Generated = z.infer<typeof generatedSchema>
type GeneratedCard = z.infer<typeof generatedCard>

// ---------- Which lessons a day's exercises build on ----------

/** Lessons whose topic a basic exercise practices: operators to arrow functions. */
const BASIC = [4, 5, 6, 7, 8]
/** Lessons a combining exercise builds on: arrays to async code. Modules (17) can't run in a card. */
const ADVANCED = [9, 10, 11, 12, 13, 14, 15, 16]

const dayNumber = (date: string) => Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000)

/**
 * The lesson each of a day's exercises requires. It rotates with the date so the topics vary from
 * day to day; 3 is coprime with the advanced list's length, so every pairing comes around.
 */
export function pickLessons(track: TrackId, date: string): string[] {
  const lessons = courses.fi.trackById.get(track)!.lessons
  const n = dayNumber(date)
  return [lessons[BASIC[n % BASIC.length]!]!.id, lessons[ADVANCED[(n * 3) % ADVANCED.length]!]!.id]
}

// ---------- Prompt ----------

export const SYSTEM = `You write daily practice exercises for Koodikoulu (Code School), a site where learners practice JavaScript (Node.js) by typing code from memory. Each exercise is a rapid-fire card: a one-line goal, test cases the learner sees, and a short model answer the learner retypes if they miss.

Rules:
- Use only what the required lesson and the lessons before it teach. Never use a feature from a later lesson.
- Exercise 1 practices the required lesson's topic in a new, everyday situation. Exercise 2 combines its required lesson's topic with earlier topics, and may be a little more demanding.
- Keep each exercise small enough to type from memory in a few minutes: a model answer of 2 to 15 lines.
- Make both exercises clearly different from the lesson's own cards and from the recent daily exercises listed.
- Write each exercise in Finnish (fi) and English (en). Finnish is the primary language: write natural Finnish, not a translation, and use Finnish names for functions, variables and strings, as the Finnish lessons do. The English version is the same task with English names. Both versions have the same structure and the same number of examples.
- prompt: a one-line goal in inline markdown (\`code\`, **bold**). Put the logic in steps when there are branches, loops or several operations, using the names the model answer uses ("If …, return …", "For each …"). Otherwise steps is [].
- examples: test cases. code is an expression evaluated after the learner's answer (or several lines whose last line is the expression); result is a JavaScript expression its value must equal (compared by value, so arrays and objects work; strings in double quotes). For code that must throw, put the exact error message in throws and leave result "". Otherwise throws is "". Give 2 to 4 examples, covering ordinary and edge cases.
- output: the exact printed output when the exercise is about console.log, otherwise "". setup: code given to the learner that runs before their answer, otherwise "". tests: hidden expressions that must be truthy, only for what examples can't show; usually []. Prefer examples.
- hint: one short sentence, or "".
- solution: the model answer in the course's style: semicolons, double quotes, 2-space indentation, ending with a newline. It must pass every example, output and test, and an empty answer must fail them.
- No randomness, current dates or times, network or file access.

Return exactly ${DAILY_PER_DAY} exercises in the order given.`

const lessonFiles = new Map<string, Record<Locale, string>>()

/** The raw YAML of each lesson, by id, for showing the model the course's own cards. */
async function lessonFile(id: string, locale: Locale): Promise<string> {
  if (lessonFiles.size === 0) {
    for (const l of LOCALES) {
      for (const path of new Glob(`src/content/${l}/*/*.yaml`).scanSync()) {
        const text = await Bun.file(path).text()
        const lessonId = /^id: (\S+)/m.exec(text)?.[1]
        if (!lessonId) continue
        const entry = lessonFiles.get(lessonId) ?? ({} as Record<Locale, string>)
        entry[l] = text
        lessonFiles.set(lessonId, entry)
      }
    }
  }
  return lessonFiles.get(id)?.[locale] ?? ''
}

/** Only the Finnish cards: the English file already shows the theory. */
const cardsOnly = (yaml: string) => yaml.slice(yaml.indexOf('\ncards:') + 1)

export async function buildPrompt(track: TrackId, date: string, requires: string[], recentPrompts: string[]): Promise<string> {
  const lessons = courses.en.trackById.get(track)!.lessons
  const last = Math.max(...requires.map((id) => lessons.findIndex((l) => l.id === id)))
  const outline = lessons
    .slice(0, last + 1)
    .map((l, i) => `${i}. ${l.id}: ${l.title}. ${l.summary}`)
    .join('\n')
  const sections = await Promise.all(
    [...new Set(requires)].map(
      async (id) =>
        `<lesson id="${id}" language="en">\n${await lessonFile(id, 'en')}</lesson>\n<lesson-cards id="${id}" language="fi">\n${cardsOnly(await lessonFile(id, 'fi'))}</lesson-cards>`,
    ),
  )
  return [
    `Write the daily exercises for ${date}.`,
    '',
    ...requires.map((id, i) => `Exercise ${i + 1} requires lesson ${id} (${lessons.find((l) => l.id === id)!.title}).`),
    '',
    'The lessons up to the last required one:',
    outline,
    '',
    'The required lessons, with their theory and cards:',
    ...sections,
    '',
    'Recent daily exercises, not to repeat:',
    recentPrompts.length ? recentPrompts.map((p) => `- ${p}`).join('\n') : '(none yet)',
  ].join('\n')
}

// ---------- Converting and checking ----------

/** A generated card in the lesson YAML format, without its empty fields. */
export function toCard(id: string, g: GeneratedCard): Record<string, unknown> {
  const steps = g.steps
    .map((s) => (typeof s === 'string' ? s.trim() : s.map((sub) => sub.trim()).filter(Boolean)))
    .filter((s) => s.length > 0)
  return {
    id,
    prompt: g.prompt.trim(),
    ...(steps.length ? { steps } : {}),
    check: 'test',
    ...(g.setup.trim() ? { setup: g.setup.trimEnd() + '\n' } : {}),
    ...(g.examples.length
      ? { examples: g.examples.map((e) => (e.throws.trim() ? { code: e.code.trim(), throws: e.throws.trim() } : { code: e.code.trim(), result: e.result.trim() })) }
      : {}),
    ...(g.output.trim() ? { output: g.output.trimEnd() } : {}),
    ...(g.tests.length ? { tests: g.tests.map((t) => t.trim()).filter(Boolean) } : {}),
    ...(g.hint.trim() ? { hint: g.hint.trim() } : {}),
    solution: g.solution.trimEnd() + '\n',
  }
}

export function toDays(track: TrackId, date: string, requires: string[], g: Generated): Record<Locale, RawDay> {
  const day = (locale: Locale): RawDay => ({
    date,
    exercises: g.exercises.map((ex, i) => ({ requires: requires[i] ?? '', card: toCard(dailyCardId(track, date, i + 1), ex[locale]) })),
  })
  return { fi: day('fi'), en: day('en') }
}

type RunResult = { ok: true; results: boolean[] } | { ok: false; error: string }

/** Runs a check program in a worker, stopping it after `ms` (generated code may loop forever). */
export function runChecked(program: string, ms = 5000): Promise<RunResult> {
  return new Promise((resolve) => {
    const worker = new Worker(new URL('./checkWorker.ts', import.meta.url).href)
    const timer = setTimeout(() => {
      worker.terminate()
      resolve({ ok: false, error: `timed out after ${ms} ms` })
    }, ms)
    worker.onmessage = (e: MessageEvent<RunResult>) => {
      clearTimeout(timer)
      worker.terminate()
      resolve(e.data)
    }
    worker.onerror = (e) => {
      clearTimeout(timer)
      worker.terminate()
      resolve({ ok: false, error: e.message })
    }
    worker.postMessage(program)
  })
}

/** Everything wrong with a generated day, as messages the model can act on. Empty when it is good. */
export async function checkDays(track: TrackId, days: Record<Locale, RawDay>): Promise<string[]> {
  const problems: string[] = []
  const fi = days.fi.exercises
  const en = days.en.exercises
  if (fi.length !== DAILY_PER_DAY) return [`Return exactly ${DAILY_PER_DAY} exercises, not ${fi.length}.`]

  for (const locale of LOCALES) {
    let built
    try {
      built = buildDaily([{ track, months: [[days[locale]]] }], courses[locale].tracks)[0]!
    } catch (e) {
      problems.push(`${locale}: ${e instanceof Error ? e.message : String(e)}`)
      continue
    }
    for (const [i, { card }] of built.exercises.entries()) {
      const where = `Exercise ${i + 1} (${locale})`
      if (card.check !== 'test') continue
      if (card.prompt.includes('\n')) problems.push(`${where}: the prompt must be one line.`)
      if (card.solution.trimEnd().split('\n').length > 20) problems.push(`${where}: the model answer is too long to type from memory.`)
      problems.push(...(await checkCard(where, card)))
    }
  }

  for (let i = 0; i < Math.min(fi.length, en.length); i++) {
    const a = fi[i]!.card
    const b = en[i]!.card
    const count = (c: Record<string, unknown>, key: string) => (Array.isArray(c[key]) ? (c[key] as unknown[]).length : c[key] ? 1 : 0)
    for (const key of ['examples', 'steps', 'tests', 'output', 'setup']) {
      if (count(a, key) !== count(b, key)) problems.push(`Exercise ${i + 1}: the Finnish and English versions have a different number of ${key}.`)
    }
  }
  return problems
}

async function checkCard(where: string, card: Extract<DeckCard, { check: 'test' }>): Promise<string[]> {
  const tests = cardTests(card, card.language)
  const solution = await runChecked(buildProgram(card.setup, card.solution, tests))
  const empty = await runChecked(buildProgram(card.setup, '', tests))
  const problems: string[] = []
  if (!solution.ok) problems.push(`${where}: the model answer throws or never finishes: ${solution.error}`)
  else {
    const failing = tests.filter((_, i) => !solution.results[i])
    if (failing.length) problems.push(`${where}: the model answer fails these checks: ${failing.join(' | ')}`)
  }
  if (empty.ok && empty.results.every(Boolean)) problems.push(`${where}: an empty answer passes every check, so the checks test nothing.`)
  return problems
}

// ---------- The generation loop ----------

/** One model reply: its parsed output (null if it didn't match the schema) and the content to send back. */
export type ModelReply = { output: Generated | null; content: unknown; problem?: string }
export type Message = { role: 'user' | 'assistant'; content: unknown }
/** Calls the model with the conversation so far. Injected, so tests can run the loop without the API. */
export type Model = (system: string, messages: Message[]) => Promise<ModelReply>

export const MAX_ATTEMPTS = 3

/**
 * Generates one day: asks the model, checks the result, and on problems sends them back for a fix,
 * up to MAX_ATTEMPTS times. Returns the days to write, or the last problems.
 */
export async function generateDay(
  model: Model,
  track: TrackId,
  date: string,
  recentPrompts: string[],
  log: (s: string) => void = () => {},
): Promise<{ ok: true; days: Record<Locale, RawDay> } | { ok: false; problems: string[] }> {
  const requires = pickLessons(track, date)
  const messages: Message[] = [{ role: 'user', content: await buildPrompt(track, date, requires, recentPrompts) }]
  let problems: string[] = []
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const reply = await model(SYSTEM, messages)
    if (!reply.output) {
      problems = [reply.problem ?? 'The reply did not match the output format.']
    } else {
      const days = toDays(track, date, requires, reply.output)
      problems = await checkDays(track, days)
      if (problems.length === 0) return { ok: true, days }
    }
    log(`  attempt ${attempt}: ${problems.length} problem(s)\n${problems.map((p) => `    - ${p}`).join('\n')}`)
    // Without usable output there is nothing to correct: ask again from the start.
    if (!reply.output) continue
    messages.push({ role: 'assistant', content: reply.content })
    messages.push({ role: 'user', content: `Some checks failed. Fix these and return both exercises again, in full:\n${problems.map((p) => `- ${p}`).join('\n')}` })
  }
  return { ok: false, problems }
}
