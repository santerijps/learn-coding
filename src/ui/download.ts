/** Saves text as a file in the learner's downloads folder. */
export function downloadText(name: string, text: string, type = 'text/javascript') {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}
