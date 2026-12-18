import { m } from '../i18n'
import { diffLines, type LineChange } from './diff'

/** Unchanged lines kept around each change; longer unchanged stretches are folded. */
const CONTEXT = 2

type Row = LineChange | { kind: 'fold'; count: number }

function fold(lines: LineChange[]): Row[] {
  const near = lines.map((_, i) => lines.slice(Math.max(0, i - CONTEXT), i + CONTEXT + 1).some((l) => l.kind !== 'same'))
  const rows: Row[] = []
  lines.forEach((line, i) => {
    const last = rows[rows.length - 1]
    if (near[i]) rows.push(line)
    else if (last?.kind === 'fold') last.count++
    else rows.push({ kind: 'fold', count: 1 })
  })
  return rows
}

/**
 * What a project milestone changes in the file: lines to add in green, lines to remove struck
 * through in red, and a little unchanged code around them so the learner can find the spot.
 */
export function FileDiff({ before, after }: { before: string; after: string }) {
  const rows = fold(diffLines(before, after))
  return (
    <>
      <pre className="code-block file-diff">
        <code>
          {rows.map((row, i) =>
            row.kind === 'fold' ? (
              <span key={i} className="file-diff-fold">
                {m.unchangedLines(row.count)}
                {'\n'}
              </span>
            ) : (
              <span key={i} className={`file-diff-line file-diff-${row.kind}`}>
                <span className="file-diff-mark" aria-hidden="true">
                  {row.kind === 'add' ? '+' : row.kind === 'del' ? '−' : ' '}
                </span>
                {row.kind === 'same' ? null : <span className="visually-hidden">{row.kind === 'add' ? m.diffAddLabel : m.diffDelLabel}</span>}
                {row.text}
                {'\n'}
              </span>
            ),
          )}
        </code>
      </pre>
      <p className="muted small">{m.fileDiffLegend}</p>
    </>
  )
}
