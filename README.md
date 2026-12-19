# Koodikoulu / Code School

Learn a new programming language or tool fast, by typing code from memory over and over.

Each lesson is a short piece of theory plus a few quick understanding checks (multiple choice, fill in the blank, find the bug). Finishing a lesson moves its **rapid-fire cards** into a spaced-repetition deck: the learner types the code from memory, misses are retyped from the model answer, and the FSRS algorithm schedules each card's next review just before it would be forgotten. Cards show test cases with expected results, and the ones with more logic spell it out step by step.

Every JavaScript and Python lesson also has **bonus exercises**: more cards like the lesson's, for extra repetition. They're practiced from the lesson page as often as the learner likes and never enter the review schedule.

The JavaScript track has **daily exercises**: two new cards every day, shown on the home page and the track page. Claude writes them a week ahead, and they're published only after passing the same checks as every other card (see [Daily exercises](#daily-exercises)).

The JavaScript track has a **project**, Quiz Master: a terminal quiz game built over about two weeks in ten milestones. Each milestone's function is written and tested in the app like a card, then added to `quiz.mjs` on the learner's own computer (the app shows the change as a diff) and run there with `node quiz.mjs`. By the end the learner has a whole program running on their machine (see [Projects](#projects)).

Content, in **Finnish and English**:

- **JavaScript**: 18 lessons, from installing Node.js to modules
- **Python**: 12 lessons, from installing Python to classes
- **Git**: 9 lessons, from installing Git to stash
- **Logic**: 10 lessons of logical thinking for programmers, from true and false to if–then traps, De Morgan's laws, all/some/none, counterexamples, deduction and truth-teller puzzles, sequences and logic in code. Its cards are multiple choice (`check: choice`), since the point is reasoning rather than typing code

Each programming track starts with a lesson 0 on installing the tools on Windows and Mac, running programs, and how the tools compare with the alternatives. Every lesson has at least 10 cards. In the JavaScript and Python lessons, the last few cards combine the new topic with earlier ones (a function lesson ends with functions that use variables, conditions and strings; a classes lesson with classes that hold lists and loop over them). The UI language defaults to the browser's (Finnish for Finnish browsers, English otherwise) and can be switched from the top bar at any time.

## Running it

Requires [Bun](https://bun.sh) 1.4 or newer, and `python3` for the content tests.

```bash
bun install
bun run dev      # dev server with hot reload (also serves the Python runtime)
bun run test     # type check + unit tests + content checks
bun run build    # static site into dist/
bun run daily    # generate the next week's daily exercises (needs ANTHROPIC_API_KEY)
```

Pushing to `main` runs the tests and deploys `dist/` to GitHub Pages (`.github/workflows/deploy.yml`). The first time, enable it under **Settings → Pages → Source: GitHub Actions**.

## How it works

- **Static site, no backend.** Progress lives in the learner's browser (localStorage). Routes are hash-based (`#/lesson/...`) so GitHub Pages needs no server config.
- **Answer checking** (`src/check/`):
  - `choice` cards (the logic track) show their options in a new random order each time (`src/practice/ChoiceOptions.tsx`; keys 1–9 pick one). The explanation is shown after every answer, and there is no retype step. For the "Easy" speed threshold, the time to read the puzzle counts instead of the code length.
  - `match` cards compare against the model answer and listed variants after normalization (whitespace, quote style, optional semicolons; for shell, a pasted `$ ` prompt).
  - JavaScript `test` cards run the learner's code in a throwaway Web Worker with a 2-second limit, then evaluate test expressions. Tests can read `__logs` (console output) and `__raw` (raw `console.log` arguments).
  - Python `test` cards run in [Pyodide](https://pyodide.org) (CPython in WebAssembly) in a Web Worker. The runtime (~14 MB) is copied from the `pyodide` npm package into `dist/pyodide/`, served from the same site and only downloaded when someone practices Python. Tests are Python expressions and can read `__logs` (printed lines) and call `__raises(f, ErrorType, message)`.
  - When the checker is too strict, the learner can press "my answer was right"; those cases are logged so the card can be fixed.
- **Grading is automatic** (`src/srs/scheduler.ts`): wrong is Again, a hint makes it Hard, fast recall of a known card is Easy, otherwise Good. Missed cards come back once at the end of the round, and the retype step highlights how the answer differs from the model answer (`src/ui/diff.ts`). After a correct answer, the learner's code is shown, with the model answer below it when it was written differently (formatting aside).
- **Rounds** are always 10 cards (`src/pages/PracticePage.tsx`): a track round (due → new → soonest upcoming), a single-lesson round, or the learner's weakest cards from the stats page (`src/session/weak.ts`). A bonus round (`#/bonus/<lesson>`) is all of a lesson's bonus exercises; it's logged with `mode: "bonus"` but doesn't touch the schedule or the stats.
- **Daily exercises** (`src/content/daily.ts`, `src/session/daily.ts`, `src/practice/DailyPanel.tsx`): the panel shows the day's two exercises for the learner's local date, or the latest earlier day if the generator has fallen behind. Each one unlocks when the lesson it `requires` is completed. A daily round (`#/daily/js`) is logged with `mode: "daily"`, records solved exercises in `progress.daily` and, like bonus rounds, never touches the review schedule.
- **Projects** (`src/content/project.ts`, `src/session/project.ts`, `src/practice/ProjectsPanel.tsx`, `src/pages/ProjectPage.tsx`, `src/pages/MilestonePage.tsx`): a project opens once its `requires` lessons are completed, and its milestones open one at a time (`#/project/<id>`, `#/milestone/<id>`). A milestone's card is checked like any test card and logged with `mode: "project"`; the passing answer is saved in `progress.projects`. The milestone is done when the learner ticks "it ran on my machine" (after any `checklist`). "Download my project" builds the file from the milestone files with the learner's own answers swapped in for the model answers. Projects never touch the review schedule.
- **Timed challenge** (`src/pages/ChallengePage.tsx`): as many correct answers as possible in 60 seconds, with a personal best per track. It's logged for the stats but doesn't change review scheduling.
- **Landing page** (`src/pages/LandingPage.tsx`, strings in `src/i18n/landing/`): a marketing page at `#/welcome`. It's linked from the home page footer, and the URL can be shared directly. Its "try it now" section runs three real cards through the real checker without logging or scheduling anything.
- **Data for the teacher:** the "download answer history (JSON)" button on the home page exports every attempt (answer, correct, time, hint, override), so struggling cards can be spotted.

## Writing content

Lessons are YAML files in `src/content/<locale>/<track>/`, listed in order in `src/content/<locale>/index.ts`. The schema is in `src/content/schema.ts`. A lesson looks like:

```yaml
id: js-taulukot              # prefixed with the track id; the same in every language
title: Arrays
summary: One line for the lesson list.
theory: |                    # markdown: paragraphs, ### headings, - lists, ``` code blocks
  ...
exercises:                   # understanding checks, in order
  - type: choice             # options + answer index
  - type: blank              # code with ___ per blank, blanks: [[accepted, ...], ...]
  - type: bug                # code + bugLine (1-based)
cards:                       # rapid-fire cards (at least 10)
  - id: js-array-add-unique
    prompt: Write a function `addUnique(list, item)` that adds `item` to the end of `list` if it isn't in the list yet, and returns the list.
    steps:                   # optional: the logic step by step, for cards with branches, loops or several operations
      - 'If `list` does **not** include `item`, push `item` to the end of `list`.'
      - 'Return `list`.'
    check: test              # or: match (with optional accepted: [...], and language: shell for a terminal command in a code track)
    examples:                # test cases the learner sees; `code` runs after the answer and must equal `result`
      - { code: 'addUnique(["milk"], "bread")', result: '["milk", "bread"]' }
      - { code: 'addUnique(["milk", "bread"], "milk")', result: '["milk", "bread"]' }
    solution: |
      function addUnique(list, item) {
        if (!list.includes(item)) {
          list.push(item);
        }
        return list;
      }
bonus:                       # bonus exercises (at least 5 in JavaScript and Python lessons), same format as cards
  - id: js-bonus-...
```

A multiple-choice card (used by the logic track) has no `solution`; it's filled in from the correct option:

```yaml
  - id: logic-if-consequence-true
    check: choice
    given: |                 # optional: the facts of the puzzle (block markdown), shown in a box above the question
      If you pass the exam, you get a certificate.

      Ben got a certificate.
    prompt: Did Ben pass the exam?
    code: ...                # optional: code the question is about, with codeLanguage: js | python | shell
    options: ["Yes", "No", "It can't be decided"]   # shown in random order
    answer: 2                # index of the correct option
    explanation: The rule doesn't say the exam is the only way to get a certificate.
```

Lesson theory can also use simple `|` tables, e.g. truth tables.

A `test` card is checked against everything it lists, and needs at least one of them:

- `examples`: test cases shown to the learner as a table. `result` is compared by value, so arrays and objects work; in Python, `True`, `False` and `None` must match exactly. `code` can be several lines whose last line is the value to check, and `throws: <message>` replaces `result` for code that must throw (raise) an error with that message.
- `output`: the exact printed output, shown to the learner as "Expected output".
- `tests`: hidden expressions that must be truthy, for checks the learner doesn't need to see (for example "don't use `Math.max`", or `instanceof`). `setup` code runs before the answer and is shown as "Code you are given".

Prefer examples and output over hidden tests, so the learner can see what is expected. Write the prompt as a one-line goal and put the logic in `steps` (if …, otherwise …; for each …), using the names the model answer uses.

Put the cards that combine the lesson's topic with earlier lessons at the end of the list, and use only what earlier lessons have taught. The same goes for bonus exercises: they repeat the lesson's cards with new names and values, and their ids start with `<track>-bonus-`.

`bun run test` checks every card and bonus exercise in every language: each model answer must pass its own tests (JavaScript in Bun, Python with `python3`), an empty answer must fail, exercises must be well-formed, and every language must have the same tracks, lessons and cards in the same order.

Card ids are what learners' progress is stored under, so don't rename them once published. Because ids are shared, progress carries over when a learner switches language.

## Projects

A project is one YAML file in `src/content/<locale>/projects/<track>/NN-slug.yaml`, listed in `src/content/<locale>/projects/index.ts`. Schema: `projectSchema` in `src/content/project.ts`.

```yaml
id: js-project-quiz            # <track>-project-…, the same in every language
title: Quiz Master
summary: One line for the track page.
intro: |                       # block markdown
  ...
requires: [js-funktiot, js-taulukot, js-silmukat]
file: quiz.mjs                 # the file the learner writes (.mjs: top-level await and import work)
helpers:                       # ready-made files the learner downloads
  - name: ask.mjs
    code: |
      ...
milestones:
  - id: js-project-quiz-4      # <project id>-n
    title: Ask and keep score
    intro: |                   # what it adds, and anything new it teaches
      ...
    card:                      # optional test card; its id is the milestone id
      ...
    add: |                     # how to change the file; the app shows the diff under it
      ...
    file: |                    # the whole file after this milestone (left out when unchanged)
      ...
    input: [jupiter, the moon, '8']   # what the learner types when running it
    output: |                  # what the terminal shows, typed lines included
      ...
    checklist: [...]           # optional: things to check by hand before it counts as done
```

The content tests check each card like any other, that the card's model answer is in the milestone's `file` verbatim (so the learner's own code can replace it in the download), and that every milestone's file really runs with Bun: given `input` on stdin, with `Math.random` seeded, it must print exactly `output`. The helper `ask.mjs` echoes typed lines when stdin isn't a terminal, so the piped output looks like a real session. When you change a milestone's `file`, later milestones that build on it usually need the same change, and `bun run test` shows any `output` that no longer matches.

## Daily exercises

Daily exercises are in `src/content/<locale>/daily/<track>/YYYY-MM.yaml`, one list of days per month:

```yaml
- date: '2026-12-05'
  exercises:                 # exactly two
    - requires: js-ehtolauseet   # the lesson it builds on; it unlocks when that lesson is completed
      card:                  # a test card, as in the lessons
        id: js-daily-2026-12-05-1   # <track>-daily-<date>-<n>
        ...
```

`scripts/daily.ts` generates them with Claude (`bun run daily`, which needs `ANTHROPIC_API_KEY`). It fills in every missing day from today (UTC) to a week ahead:

1. The lessons rotate with the date: exercise 1 practices a basic lesson (operators to arrow functions) and exercise 2 combines a later lesson (arrays to async) with earlier topics.
2. The prompt has the course outline up to those lessons, their theory and cards, and the last 60 days' exercises so they aren't repeated. Claude returns both languages as structured JSON (`scripts/daily/generate.ts`).
3. Each card is checked like the lessons are, in a worker that stops code that never ends: the model answer must pass, an empty answer must fail, and Finnish and English must match. On problems Claude gets them back and tries again, up to three times.
4. The day is written to both languages' month files, and `src/content/<locale>/daily/index.ts` is regenerated to bundle the last month or so (older months stay in the repo).

`.github/workflows/daily.yml` runs this every morning, runs `bun test --check`, commits to `main` and starts the deploy (a push made by the workflow doesn't start other workflows on its own). It needs the repository secret `ANTHROPIC_API_KEY`. If a day can't be generated the run fails, so GitHub notifies you, and the app keeps showing the latest day it has. Each run costs a few tens of cents of API use, and nothing when the week ahead is already filled.

To change a published day, edit its YAML in both languages, or regenerate it with `bun scripts/daily.ts --date YYYY-MM-DD`. `bun scripts/daily.ts --prompt` prints today's prompt without calling the API. Daily ids are built from the date, so they're never reused.

## Languages

UI strings are in `src/i18n/<locale>.ts` (`fi.ts` defines the `Messages` shape) and content in `src/content/<locale>/`. To add a language, add both, register them in `src/i18n/index.ts` and `src/content/index.ts`, and keep the lesson and card ids the same as in the other languages.
