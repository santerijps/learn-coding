import { describe, expect, test } from 'bun:test'
import { courses } from '../src/content'
import { learnerFile, milestoneStates } from '../src/content/project'
import { downloadableFile, projectStatus } from '../src/session/project'
import { emptyProgress, updateMilestone, type Progress } from '../src/storage/progress'

const project = courses.en.projectById.get('js-project-quiz')!
const [first, second, third] = project.milestones

const withLessons = (p: Progress): Progress => ({ ...p, lessons: Object.fromEntries(project.requires.map((id) => [id, '2026-12-01'])) })

describe('projects', () => {
  test('milestones open one at a time', () => {
    expect(milestoneStates(project, () => false).slice(0, 3)).toEqual(['open', 'locked', 'locked'])
    expect(milestoneStates(project, (id) => id === first!.id).slice(0, 3)).toEqual(['done', 'open', 'locked'])
  })

  test('a project opens once its required lessons are completed', () => {
    expect(projectStatus(project, emptyProgress()).unlocked).toBe(false)
    const status = projectStatus(project, withLessons(emptyProgress()))
    expect(status).toMatchObject({ unlocked: true, done: 0, current: { id: first!.id } })
  })

  test('a milestone is done once it ran on the learner’s machine', () => {
    let p = withLessons(emptyProgress())
    p = { ...p, projects: updateMilestone(p.projects, first!.id, { code: 'x', passed: 'now' }) }
    expect(projectStatus(project, p).done).toBe(0)
    p = { ...p, projects: updateMilestone(p.projects, first!.id, { done: 'now' }) }
    expect(projectStatus(project, p)).toMatchObject({ done: 1, current: { id: second!.id } })
    expect(p.projects[first!.id]).toEqual({ code: 'x', passed: 'now', done: 'now' })
  })

  test('unchanged files are inherited from the milestone before', () => {
    const last = project.milestones[project.milestones.length - 1]!
    const before = project.milestones[project.milestones.length - 2]!
    expect(last.file).toBe(before.file)
    expect(last.previousFile).toBe(before.file)
    expect(first!.previousFile).toBe('')
  })

  test("the downloaded file has the learner's own code in place of the model answers", () => {
    const own = 'function welcome(topic) {\n  return "Hi $& " + topic;\n}'
    const file = learnerFile(project, 2, (id) => (id === first!.id ? own : undefined))
    expect(file).toContain(own)
    expect(file).not.toContain(first!.card!.solution)
    // Milestones without the learner's code keep the model answer.
    expect(file).toContain(third!.card!.solution)
  })

  test('the downloaded file goes as far as the learner has got', () => {
    let p = withLessons(emptyProgress())
    expect(downloadableFile(project, p)).toBe(first!.file)
    p = { ...p, projects: updateMilestone(p.projects, second!.id, { code: second!.card!.solution, passed: 'now' }) }
    expect(downloadableFile(project, p)).toBe(second!.file)
  })
})
