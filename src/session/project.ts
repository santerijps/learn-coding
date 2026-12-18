import { learnerFile, milestoneStates, type Milestone, type MilestoneState, type Project } from '../content/project'
import type { Progress } from '../storage/progress'

export type ProjectStatus = {
  /** All the required lessons are completed. */
  unlocked: boolean
  states: MilestoneState[]
  done: number
  /** The milestone to work on next, or undefined when the project is finished. */
  current?: Milestone
}

export function projectStatus(project: Project, progress: Progress): ProjectStatus {
  const states = milestoneStates(project, (id) => !!progress.projects[id]?.done)
  const open = states.indexOf('open')
  return {
    unlocked: project.requires.every((id) => !!progress.lessons[id]),
    states,
    done: states.filter((s) => s === 'done').length,
    current: open >= 0 ? project.milestones[open] : undefined,
  }
}

/**
 * The project file as far as the learner has got, with their own code: up to the last milestone
 * whose tests passed or that is done. Before that, the first milestone's file.
 */
export function downloadableFile(project: Project, progress: Progress): string {
  let upTo = 0
  project.milestones.forEach((ms, i) => {
    const p = progress.projects[ms.id]
    if (p?.done || p?.passed) upTo = i
  })
  return learnerFile(project, upTo, (id) => progress.projects[id]?.code)
}
