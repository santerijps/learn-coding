import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { DAILY_TRACKS } from '../src/content/daily'
import { LOCALES, readDays, writeDay, writeIndex } from './daily/files'
import { buildPrompt, generatedSchema, generateDay, pickLessons, SYSTEM, type Model } from './daily/generate'

/**
 * Generates daily exercises with Claude, ahead of time: every missing day from today (UTC) to
 * `--days` days ahead. Each day is checked like the lessons are (the model answer passes, an empty
 * answer fails) before it is written. Run daily by .github/workflows/daily.yml.
 *
 *   bun scripts/daily.ts                  fill in the next 7 days (needs ANTHROPIC_API_KEY)
 *   bun scripts/daily.ts --days 3         fill in the next 3 days
 *   bun scripts/daily.ts --date 2027-01-05   (re)generate one day
 *   bun scripts/daily.ts --prompt         print the prompt for today without calling the API
 *
 * Exits with 1 if any day could not be generated; the days that could are still written.
 */

const MODEL = 'claude-opus-5-5'
const RECENT_DAYS = 60

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`)
  return i >= 0 ? process.argv[i + 1] : undefined
}

const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

const today = arg('today') ?? new Date().toISOString().slice(0, 10)
const lead = Number(arg('days') ?? 7)
const only = arg('date')

const claudeModel = (): Model => {
  const client = new Anthropic()
  return async (system, messages) => {
    const stream = client.beta.messages.stream({
      model: MODEL,
      max_tokens: 64000,
      thinking: { type: 'adaptive' },
      output_config: { effort: 'high', format: betaZodOutputFormat(generatedSchema) },
      // If the request is declined, the API retries it on a fallback model chosen for the reason.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system,
      messages: messages as Anthropic.Beta.BetaMessageParam[],
    })
    const message = await stream.finalMessage()
    const u = message.usage
    console.log(`  ${message.model}: ${u.input_tokens} in, ${u.output_tokens} out, stop: ${message.stop_reason}`)
    if (message.stop_reason === 'refusal') return { output: null, content: message.content, problem: 'The request was declined.' }
    if (message.stop_reason === 'max_tokens') return { output: null, content: message.content, problem: 'The reply was cut off.' }
    return { output: message.parsed_output ?? null, content: message.content }
  }
}

async function recentPrompts(track: (typeof DAILY_TRACKS)[number], before: string): Promise<string[]> {
  const since = addDays(before, -RECENT_DAYS)
  return (await readDays('en', track))
    .filter((d) => d.date >= since && d.date < before)
    .flatMap((d) => d.exercises.map((e) => String(e.card.prompt)))
}

if (process.argv.includes('--prompt')) {
  const track = DAILY_TRACKS[0]!
  console.log(`<system>\n${SYSTEM}\n</system>\n`)
  console.log(await buildPrompt(track, today, pickLessons(track, today), await recentPrompts(track, today)))
  process.exit(0)
}

if (!process.env.ANTHROPIC_API_KEY) {
  console.error('ANTHROPIC_API_KEY is not set.')
  process.exit(1)
}

/**
 * Errors that will fail every request the same way (no credits, a bad key, no access): stop at the
 * first one instead of trying every day. The SDK has already retried rate limits and server errors.
 */
const isFatal = (e: unknown) => e instanceof Anthropic.APIError && [400, 401, 403, 404].includes(e.status ?? 0)

const model = claudeModel()
const failed: string[] = []
let stopped = false
tracks: for (const track of DAILY_TRACKS) {
  const existing = new Set((await Promise.all(LOCALES.map((l) => readDays(l, track)))).map((days) => days.map((d) => d.date)).reduce((a, b) => a.filter((d) => b.includes(d))))
  const dates = only ? [only] : Array.from({ length: lead }, (_, i) => addDays(today, i)).filter((d) => !existing.has(d))
  for (const date of dates) {
    console.log(`${track} ${date}: ${pickLessons(track, date).join(' + ')}`)
    let result: Awaited<ReturnType<typeof generateDay>>
    try {
      result = await generateDay(model, track, date, await recentPrompts(track, date), console.log)
    } catch (e) {
      failed.push(`${track} ${date}`)
      const message = e instanceof Anthropic.APIError ? `Claude API error ${e.status}: ${e.message}` : String(e)
      console.error(`  failed: ${message}`)
      if (isFatal(e)) {
        stopped = true
        break tracks
      }
      continue
    }
    if (!result.ok) {
      failed.push(`${track} ${date}`)
      console.error(`  failed:\n${result.problems.map((p) => `    - ${p}`).join('\n')}`)
      continue
    }
    for (const locale of LOCALES) await writeDay(locale, track, result.days[locale])
    console.log(`  written: ${result.days.en.exercises.map((e) => e.card.prompt).join(' / ')}`)
  }
}
for (const locale of LOCALES) await writeIndex(locale, DAILY_TRACKS, today)

if (failed.length) {
  console.error(`Could not generate: ${failed.join(', ')}${stopped ? ' (stopped: the API refuses every request until this is fixed)' : ''}`)
  process.exit(1)
}
