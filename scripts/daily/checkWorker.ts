import { runProgram } from '../../src/check/program'

declare const self: Worker

/** Runs one test card program off the main thread, so the generator can stop code that never ends. */
self.onmessage = async (e: MessageEvent<string>) => {
  try {
    self.postMessage({ ok: true, results: await runProgram(e.data) })
  } catch (err) {
    self.postMessage({ ok: false, error: String(err) })
  }
}
