import { lessonSchema, type Card, type DeckCard, type Track, type TrackId, type AnswerLanguage } from './schema'
import { buildDaily, type DailyDay, type DailySource } from './daily'
import { buildProjects, type Milestone, type Project, type ProjectSource } from './project'

export type TrackSource = {
  id: TrackId
  title: string
  description: string
  language: AnswerLanguage
  /** Raw lesson data in course order (parsed YAML). */
  lessons: unknown[]
}

export type Course = {
  tracks: Track[]
  trackById: Map<TrackId, Track>
  /** The spaced-repetition deck: every lesson's `cards`. */
  deck: DeckCard[]
  cardById: Map<string, DeckCard>
  /** Every lesson's bonus exercises, outside the deck. */
  bonusDeck: DeckCard[]
  bonusById: Map<string, DeckCard>
  /** Daily exercises, sorted by date. Outside the deck, like bonus exercises. */
  daily: DailyDay[]
  /** Projects, in course order per track. Their milestone cards are outside the deck too. */
  projects: Project[]
  projectById: Map<string, Project>
  milestoneById: Map<string, { project: Project; milestone: Milestone }>
}

/** Validates raw lesson data into a course. Throws with the lesson and field path on any problem. */
export function buildCourse(sources: TrackSource[], daily: DailySource[] = [], projectSources: ProjectSource[] = []): Course {
  const ids = new Set<string>()
  const claim = (id: string, where: string) => {
    if (ids.has(id)) throw new Error(`${where}: duplicate id "${id}"`)
    ids.add(id)
  }

  const tracks: Track[] = sources.map((src) => ({
    ...src,
    lessons: src.lessons.map((raw, i) => {
      const result = lessonSchema.safeParse(raw)
      if (!result.success) {
        const issues = result.error.issues.map((x) => `${x.path.join('.')}: ${x.message}`).join('; ')
        throw new Error(`${src.id} lesson #${i + 1}: ${issues}`)
      }
      const lesson = result.data
      claim(lesson.id, src.id)
      for (const card of [...lesson.cards, ...lesson.bonus]) claim(card.id, lesson.id)
      return lesson
    }),
  }))

  const toDeck = (pick: (l: Track['lessons'][number]) => Card[]): DeckCard[] =>
    tracks.flatMap((t) =>
      t.lessons.flatMap((l) =>
        pick(l).map((c) => ({ ...c, lessonId: l.id, lessonTitle: l.title, track: t.id, language: ('language' in c && c.language) || t.language })),
      ),
    )
  const deck = toDeck((l) => l.cards)
  const bonusDeck = toDeck((l) => l.bonus)

  const projects = buildProjects(projectSources, tracks, claim)

  return {
    tracks,
    trackById: new Map(tracks.map((t) => [t.id, t])),
    deck,
    cardById: new Map(deck.map((c) => [c.id, c])),
    bonusDeck,
    bonusById: new Map(bonusDeck.map((c) => [c.id, c])),
    daily: buildDaily(daily, tracks),
    projects,
    projectById: new Map(projects.map((p) => [p.id, p])),
    milestoneById: new Map(projects.flatMap((project) => project.milestones.map((milestone) => [milestone.id, { project, milestone }]))),
  }
}
