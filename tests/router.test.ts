import { expect, test } from 'bun:test'
import { href, parseRoute, type Route } from '../src/app/router'

test('routes round-trip through their hash', () => {
  const routes: Route[] = [
    { name: 'home' },
    { name: 'welcome' },
    { name: 'track', track: 'js' },
    { name: 'lesson', lessonId: 'js-muuttujat' },
    { name: 'practice', track: 'git' },
    { name: 'practice-lesson', lessonId: 'git-haarat' },
    { name: 'bonus', lessonId: 'js-funktiot' },
    { name: 'practice-weak', track: 'js' },
    { name: 'challenge', track: 'git' },
    { name: 'stats', track: 'js' },
    { name: 'cheatsheet', track: 'js' },
    { name: 'daily', track: 'js' },
    { name: 'project', projectId: 'js-project-quiz' },
    { name: 'milestone', milestoneId: 'js-project-quiz-3' },
  ]
  for (const r of routes) expect(parseRoute(href(r))).toEqual(r)
})

test('unknown routes are not found', () => {
  expect(parseRoute('#/track/python').name).toBe('notFound')
  expect(parseRoute('#/stats').name).toBe('notFound')
  expect(parseRoute('#/nope').name).toBe('notFound')
  expect(parseRoute('').name).toBe('home')
})
