import { z } from 'zod'

const id = z.string().regex(/^[a-z0-9-]+$/, 'ids are lowercase-kebab-case')

// ---------- Rapid-fire cards (the spaced-repetition deck) ----------

const cardBase = {
  id,
  /** Inline markdown: `code` and **bold**. */
  prompt: z.string().min(1),
  /** The model answer: shown after a miss and retyped by the learner. */
  solution: z.string().min(1),
  hint: z.string().optional(),
  /**
   * The logic spelled out step by step (inline markdown), for cards with branches, loops or several
   * operations. A nested list holds the sub-steps of the step before it, e.g. what to do inside a loop.
   */
  steps: z.array(z.union([z.string().min(1), z.array(z.string().min(1)).min(1)])).optional(),
}

/** The answer is normalized and compared against `solution` plus any `accepted` variants. */
const matchCard = z.strictObject({
  ...cardBase,
  check: z.literal('match'),
  /** Overrides the track's answer language, e.g. a terminal command (`shell`) in the JavaScript track. */
  language: z.enum(['js', 'python', 'shell']).optional(),
  accepted: z.array(z.string().min(1)).default([]),
})

/**
 * A test case the learner sees: running `code` after their answer should give `result`, an
 * expression in the track's language compared by value (so arrays and objects work too; in Python,
 * `True`, `False` and `None` must be exactly those). `code` is an expression, or several lines whose
 * last line is the expression to check. With `throws` instead of `result`, the code must throw an
 * error with exactly that message.
 */
const example = z.union([
  z.strictObject({ code: z.string().min(1), result: z.string().min(1) }),
  z.strictObject({ code: z.string().min(1), throws: z.string().min(1) }),
])

/**
 * The answer runs after `setup`, then it is checked against everything the card lists:
 * - `examples`: test cases shown to the learner (see `example`);
 * - `output`: the exact printed output, also shown to the learner;
 * - `tests`: hidden expressions that must be truthy, for checks that aren't simple test cases.
 * Tests are written in the track's language. JavaScript tests can read `__logs` (console.log output
 * as strings) and `__raw` (the raw console.log arguments); Python tests can read `__logs` (printed lines).
 */
const testCard = z
  .strictObject({
    ...cardBase,
    check: z.literal('test'),
    setup: z.string().default(''),
    examples: z.array(example).default([]),
    output: z.string().optional(),
    tests: z.array(z.string().min(1)).default([]),
  })
  .refine((c) => c.examples.length > 0 || c.output !== undefined || c.tests.length > 0, {
    message: 'a test card needs examples, output or tests',
  })

/**
 * A multiple-choice card: the learner picks one of `options` (shown in random order). For reasoning
 * practice where the answer isn't code to type, e.g. the logic track. `solution` is filled in from the
 * correct option, so the cheat sheet and the other places that list model answers work unchanged.
 */
const choiceCard = z
  .strictObject({
    id,
    prompt: z.string().min(1),
    hint: z.string().optional(),
    steps: cardBase.steps,
    /** The facts the question is about, e.g. the clues of a puzzle. Block markdown, shown above the prompt. */
    given: z.string().optional(),
    /** Code shown under the prompt, e.g. a condition to evaluate. */
    code: z.string().optional(),
    /** How `code` is highlighted. Defaults to the track's language. */
    codeLanguage: z.enum(['js', 'python', 'shell']).optional(),
    options: z.array(z.string().min(1)).min(2),
    /** Index of the correct option. */
    answer: z.number().int().min(0),
    /** Why the answer is right, shown after every answer. Block markdown. */
    explanation: z.string().min(1),
    check: z.literal('choice'),
  })
  .refine((c) => c.answer < c.options.length, { message: 'answer must be an index into options' })
  .transform((c) => ({ ...c, solution: c.options[c.answer]! }))

export const cardSchema = z.discriminatedUnion('check', [matchCard, testCard, choiceCard])

// ---------- Exercises that check understanding of a lesson ----------

const exerciseBase = {
  question: z.string().min(1),
  /** Shown after a wrong answer, and after the answer is revealed. */
  explanation: z.string().min(1),
}

const choiceExercise = z.strictObject({
  ...exerciseBase,
  type: z.literal('choice'),
  code: z.string().optional(),
  options: z.array(z.string().min(1)).min(2),
  /** Index of the correct option. */
  answer: z.number().int().min(0),
})

/** `code` contains one `___` per blank; `blanks[i]` lists the accepted answers for blank i. */
const blankExercise = z.strictObject({
  ...exerciseBase,
  type: z.literal('blank'),
  code: z.string().min(1),
  blanks: z.array(z.array(z.string().min(1)).min(1)).min(1),
})

/** The learner picks the line that contains the bug. `bugLine` is 1-based. */
const bugExercise = z.strictObject({
  ...exerciseBase,
  type: z.literal('bug'),
  code: z.string().min(1),
  bugLine: z.number().int().min(1),
})

export const exerciseSchema = z.discriminatedUnion('type', [choiceExercise, blankExercise, bugExercise])

// ---------- Lessons and tracks ----------

export const lessonSchema = z.strictObject({
  id,
  title: z.string().min(1),
  summary: z.string().min(1),
  /** Block markdown: paragraphs, `###` headings, `-` lists and fenced code blocks. */
  theory: z.string().min(1),
  exercises: z.array(exerciseSchema).min(1),
  cards: z.array(cardSchema).min(1),
  /**
   * Bonus exercises: more cards like the lesson's, for extra practice. They are practiced from the
   * lesson page whenever the learner wants and never enter the spaced-repetition deck.
   */
  bonus: z.array(cardSchema).default([]),
})

export type TrackId = 'js' | 'py' | 'git' | 'logic'
export const TRACK_IDS: TrackId[] = ['js', 'py', 'git', 'logic']
/**
 * `js` and `python` answers are normalized as code (and test cards run in that language), `shell`
 * answers as terminal commands. `plain` is for a track without a programming language, like logic.
 */
export type AnswerLanguage = 'js' | 'python' | 'shell' | 'plain'

export type Card = z.infer<typeof cardSchema>
export type Example = z.infer<typeof example>
export type Exercise = z.infer<typeof exerciseSchema>
export type Lesson = z.infer<typeof lessonSchema>

export type Track = {
  id: TrackId
  title: string
  description: string
  language: AnswerLanguage
  lessons: Lesson[]
}

/** A card plus where it comes from, as the practice engine uses it. */
export type DeckCard = Card extends infer C
  ? C extends unknown
    ? Omit<C, 'language'> & { lessonId: string; lessonTitle: string; track: TrackId; language: AnswerLanguage }
    : never
  : never
