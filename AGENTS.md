# AGENTS.md

Koodikoulu / Code School: a static React app for learning JavaScript (Node.js), Python, Git and logic.
Each lesson has theory, understanding checks and rapid-fire cards, and the cards are reviewed with
spaced repetition (FSRS). There is no backend: progress lives in localStorage and the site deploys
to GitHub Pages. **README.md is the full reference**, including the lesson YAML format. Read it
before changing content or the checkers.

## Commands

Requires Bun ≥ 1.4 and `python3` (3.12 matches the Pyodide used in the browser).

```bash
bun install
bun run dev      # hot-reload dev server (scripts/dev.ts), also serves Pyodide
bun run test     # = bun test --check: type check + unit tests + content checks
bun run build    # static site into dist/ (scripts/build.ts copies Pyodide into dist/pyodide/)
```

Always run `bun run test` before committing. CI (`.github/workflows/deploy.yml`) runs the same thing
and deploys `main` to Pages.

## Layout

- `src/content/<locale>/<track>/NN-slug.yaml`: lessons. Order and registration are in
  `src/content/<locale>/index.ts` (explicit imports). Schema (zod): `src/content/schema.ts`.
  Validation and deck building: `src/content/course.ts`.
- `src/check/`: answer checking (`normalize.ts` for `match`, `program.ts` for the JS Web Worker,
  `python.ts`/`pythonProgram.ts` for Pyodide, `cardTests.ts`).
- `src/srs/scheduler.ts`: FSRS and automatic grading. `src/session/`: round building, weak
  cards, next lesson.
- `src/storage/progress.ts`: all persistence goes through here (localStorage, versioned `Progress`).
- `src/pages/`: one component per route. `src/app/router.ts`: hash routes (`#/lesson/<id>`, etc.).
- `src/practice/`, `src/exercises/`, `src/ui/`: card drill, understanding checks, editor/diff/markdown.
- `src/i18n/{fi,en}.ts`: UI strings (`fi.ts` defines the `Messages` type). `src/i18n/landing/`:
  landing page strings.
- `tests/`: bun tests. `content.test.ts` and `cardTests.test.ts` run every model answer.

## Hard rules

- **Never rename or reuse card or lesson ids.** Learners' progress is stored under them, and they are
  shared across languages.
- **Every content change goes into both `fi` and `en`**, with the same tracks, lessons, cards and bonus
  exercises in the same order and with the same ids. Tests enforce this. Finnish is the primary
  language. Write natural Finnish, not a translation.
- Lessons need **≥ 10 cards**. JS and Python lessons also need **≥ 5 bonus exercises** with ids
  `<track>-bonus-…`. Ids are prefixed with the track id (`js-`, `py-`, `git-`, `logic-`).
- Each model answer must pass its own tests, and an empty answer must fail them.
- Cards use only what earlier lessons have taught. Cards that combine the new topic with earlier
  topics go last.
- Prefer `examples`/`output` over hidden `tests`. Write the prompt as a one-line goal and put the
  logic in `steps`, using the model answer's names.
- Logic-track cards are `check: choice`, with no `solution` (it is derived from `answer`).
- New UI strings go into both `fi.ts` and `en.ts`. The type check catches a missing key.
- Keep it static: no server, no new runtime network calls. Pyodide is self-hosted and lazy-loaded.
- Keep the README up to date when you add features, tracks or content rules (lesson counts per track
  are listed there).

## Code style

TypeScript strict (`noUncheckedIndexedAccess`, `noUnusedLocals/Parameters`), `verbatimModuleSyntax`
(use `import type`), no semicolons, single quotes, 2-space indent, function components with hooks.
Short `/** */` comments explain *why*. Match the surrounding code, and don't add new dependencies
unless necessary.

## Commits

Imperative, sentence-case subject lines describing the user-visible change (e.g. "Add a logic
track with multiple-choice cards"), plus a body explaining what and why for larger changes.
