/**
 * Builds the body of the async function that checks a `test` card. The browser runs it in a
 * Web Worker and the content tests run it in Bun, so a card whose solution passes the tests
 * behaves the same way in the app.
 *
 * The program resolves to one boolean per test expression. `console` is replaced so tests can
 * inspect output through `__logs` (formatted strings) and `__raw` (the original arguments), and
 * compare values with `__eq` (deep equality for arrays and plain objects, as card examples need).
 */
export function buildProgram(setup: string, code: string, tests: string[]): string {
  const checks = tests.map((t) => `await (async () => { try { return !!(${t}); } catch { return false; } })()`)
  return [
    '"use strict";',
    'const __logs = [];',
    'const __raw = [];',
    'const __fmt = (v) => (typeof v === "string" ? v : typeof v === "object" && v !== null ? JSON.stringify(v) : String(v));',
    'const __log = (...args) => { __raw.push(args); __logs.push(args.map(__fmt).join(" ")); };',
    'const console = { log: __log, info: __log, warn: __log, error: __log };',
    'const __eq = (a, b) => {',
    '  if (a === b || (Number.isNaN(a) && Number.isNaN(b))) return true;',
    '  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;',
    '  if (Array.isArray(a) !== Array.isArray(b) || Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;',
    '  const ka = Object.keys(a), kb = Object.keys(b);',
    '  return ka.length === kb.length && ka.every((k) => Object.hasOwn(b, k) && __eq(a[k], b[k]));',
    '};',
    'const __isConst = (assign) => { try { assign(); return false; } catch (e) { return e instanceof TypeError; } };',
    setup,
    // Guards against automatic semicolon insertion joining the setup and an answer that starts with ( or [.
    ';',
    code,
    ';',
    // Let pending promise callbacks and zero-delay timers run before checking.
    'await new Promise((resolve) => setTimeout(resolve, 0));',
    `return [${checks.join(', ')}];`,
  ].join('\n')
}

export const AsyncFunction = (async () => {}).constructor as new (body: string) => () => Promise<unknown>

/** Runs a program in the current realm. Used by the worker and by the content tests. */
export async function runProgram(program: string): Promise<boolean[]> {
  return (await new AsyncFunction(program)()) as boolean[]
}
