/**
 * A small YAML writer for generated content. Bun.YAML.stringify writes multi-line strings as
 * quoted one-liners full of `\n`; this one writes them as `|` blocks, so a generated solution reads
 * like the hand-written lessons. Other strings are plain when that is unambiguous, else single-quoted,
 * else JSON-quoted (a JSON string is a valid YAML double-quoted string).
 */

type Value = string | number | boolean | Value[] | { [key: string]: Value | undefined }

const PLAIN = /^[A-Za-z_][\w-]*$/
const RESERVED = /^(true|false|null|yes|no|on|off|y|n)$/i

function scalar(s: string): string {
  if (PLAIN.test(s) && !RESERVED.test(s)) return s
  // Single quotes keep code readable ('"Ada"'); they can't hold line breaks or control characters.
  if (!/[\x00-\x1f\x7f]/.test(s)) return `'${s.replaceAll("'", "''")}'`
  return JSON.stringify(s)
}

/** A multi-line string as a block scalar, or undefined when a block can't represent it exactly. */
function block(s: string, indent: string): string | undefined {
  if (!s.includes('\n') || s.includes('\r') || /^[ \t]/.test(s) || s.endsWith('\n\n')) return undefined
  const header = s.endsWith('\n') ? '|' : '|-'
  const lines = s.replace(/\n$/, '').split('\n')
  return `${header}\n${lines.map((l) => (l ? indent + l : '')).join('\n')}`
}

function lines(value: Value, indent: string): string {
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    return value
      .map((item) => {
        if (typeof item === 'object' && !Array.isArray(item)) {
          // The first key goes on the dash line: "- key: value".
          const body = lines(item, indent + '  ')
          return `${indent}- ${body.slice(indent.length + 2)}`
        }
        return `${indent}- ${inline(item, indent + '  ')}`
      })
      .join('\n')
  }
  if (typeof value === 'object') {
    return Object.entries(value)
      .filter(([, v]) => v !== undefined)
      .map(([key, v]) => {
        const k = scalar(key)
        if (Array.isArray(v) && v.length > 0) return `${indent}${k}:\n${lines(v, indent + '  ')}`
        if (typeof v === 'object' && !Array.isArray(v)) return `${indent}${k}:\n${lines(v, indent + '  ')}`
        return `${indent}${k}: ${inline(v!, indent + '  ')}`
      })
      .join('\n')
  }
  return indent + inline(value, indent + '  ')
}

function inline(value: Value, indent: string): string {
  if (typeof value === 'string') return block(value, indent) ?? scalar(value)
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value) && value.length === 0) return '[]'
  return '\n' + lines(value, indent)
}

export function toYaml(value: Value, header = ''): string {
  return `${header}${lines(value, '')}\n`
}
