import { z } from 'zod'
import { cardSchema, type DeckCard, type Track, type TrackId } from './schema'

/**
 * Projects: one real program built over about two weeks, in milestones of 20–40 minutes. Each
 * milestone's function is written and tested in the app like a card, then added to a file on the
 * learner's own computer and run there with Node. Projects live in
 * src/content/<locale>/projects/<track>/NN-slug.yaml and, like bonus exercises, never enter the
 * review schedule.
 */

const id = z.string().regex(/^[a-z0-9-]+$/, 'ids are lowercase-kebab-case')
const fileName = z.string().regex(/^[a-z0-9-]+\.m?js$/, 'file names are like quiz.mjs')

const milestoneSchema = z.strictObject({
  id,
  title: z.string().min(1),
  /** What this milestone adds and why, plus anything new it teaches. Block markdown. */
  intro: z.string().min(1),
  /** The function to write and test in the app. Its id is the milestone's id. */
  card: cardSchema.optional(),
  /** How to change the project file. Block markdown; the app shows the changes as a diff under it. */
  add: z.string().optional(),
  /**
   * The whole project file after this milestone, with the model answers. Left out when the file
   * doesn't change. The app swaps in the learner's own passing answers when they download it.
   */
  file: z.string().optional(),
  /** Lines the learner types when running the program. */
  input: z.array(z.string()).default([]),
  /** What the terminal shows when the program runs with `input`, typed lines included. */
  output: z.string().optional(),
  /** Things to check by hand before the milestone counts as done (inline markdown). */
  checklist: z.array(z.string().min(1)).default([]),
})

export const projectSchema = z.strictObject({
  id,
  title: z.string().min(1),
  summary: z.string().min(1),
  /** Block markdown, shown at the top of the project page. */
  intro: z.string().min(1),
  /** Lessons that must be completed before the project opens. */
  requires: z.array(z.string().min(1)).min(1),
  /** The file the learner writes. */
  file: fileName,
  /** Ready-made files the learner downloads and doesn't need to understand yet. */
  helpers: z.array(z.strictObject({ name: fileName, code: z.string().min(1) })).default([]),
  milestones: z.array(milestoneSchema).min(2),
})

type MilestoneData = z.infer<typeof milestoneSchema>

export type Milestone = Omit<MilestoneData, 'card' | 'file'> & {
  card?: Extract<DeckCard, { check: 'test' }>
  /** The project file after this milestone (inherited from the previous one when unchanged). */
  file: string
  /** The project file before this milestone: empty for the first one. */
  previousFile: string
  /** 0-based position in the project. */
  index: number
}

export type Project = Omit<z.infer<typeof projectSchema>, 'milestones'> & {
  track: TrackId
  milestones: Milestone[]
}

/** A track's raw project files (parsed YAML), in course order. */
export type ProjectSource = { track: TrackId; projects: unknown[] }

/** Validates raw project data. Throws with the project and field path on any problem. */
export function buildProjects(sources: ProjectSource[], tracks: Track[], claim: (id: string, where: string) => void): Project[] {
  return sources.flatMap((src) => {
    const track = tracks.find((t) => t.id === src.track)
    if (!track) throw new Error(`projects: unknown track "${src.track}"`)
    return src.projects.map((raw, i) => {
      const result = projectSchema.safeParse(raw)
      if (!result.success) {
        const issues = result.error.issues.map((x) => `${x.path.join('.')}: ${x.message}`).join('; ')
        throw new Error(`${src.track} project #${i + 1}: ${issues}`)
      }
      const p = result.data
      claim(p.id, src.track)
      if (!p.id.startsWith(`${track.id}-project-`)) throw new Error(`${p.id}: project ids start with ${track.id}-project-`)
      for (const r of p.requires) if (!track.lessons.some((l) => l.id === r)) throw new Error(`${p.id}: unknown lesson "${r}"`)
      let file = ''
      const milestones = p.milestones.map((ms, index): Milestone => {
        claim(ms.id, p.id)
        if (!ms.id.startsWith(`${p.id}-`)) throw new Error(`${ms.id}: milestone ids start with ${p.id}-`)
        if (index === 0 && ms.file === undefined) throw new Error(`${ms.id}: the first milestone needs a file`)
        let card: Milestone['card']
        if (ms.card) {
          if (ms.card.id !== ms.id) throw new Error(`${ms.id}: the card id must be the milestone id`)
          if (ms.card.check !== 'test') throw new Error(`${ms.id}: project cards are test cards`)
          card = { ...ms.card, lessonId: p.id, lessonTitle: p.title, track: track.id, language: track.language }
        }
        const previousFile = file
        file = ms.file ?? file
        return { ...ms, card, file, previousFile, index }
      })
      return { ...p, track: track.id, milestones }
    })
  })
}

/** Where the learner is in a project. */
export type MilestoneState = 'done' | 'open' | 'locked'

/**
 * A milestone opens when the one before it is done, and is done once the learner has run it on
 * their own machine (for a milestone with a card, after its tests have passed).
 */
export function milestoneStates(project: Project, done: (milestoneId: string) => boolean): MilestoneState[] {
  let open = true
  return project.milestones.map((ms) => {
    if (done(ms.id)) return 'done'
    const state = open ? 'open' : 'locked'
    open = false
    return state
  })
}

/**
 * The project file after a milestone with the learner's own code: every model answer that appears
 * in the file verbatim is replaced by the learner's passing answer for that card, if they have one.
 */
export function learnerFile(project: Project, upTo: number, code: (milestoneId: string) => string | undefined): string {
  let file = project.milestones[upTo]?.file ?? ''
  for (const ms of project.milestones.slice(0, upTo + 1)) {
    const own = code(ms.id)
    const model = ms.card?.solution
    if (own?.trim() && model && file.includes(model)) file = file.replace(model, () => own.trimEnd() + '\n')
  }
  return file
}
