export const escapeText = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const words =
  'fn let var match test record for in if else while uses use noalloc retains return break continue true false none'.split(
    ' ',
  )
const tokens = /\/\/.*|"(?:[^"\\]|\\.)*"|\b(?:\d+(?:\.\d+)?(?:KiB|MiB|B)?|[a-zA-Z_]\w*)\b/g
export function highlight(line: string) {
  let start = 0,
    result = ''
  for (const token of line.matchAll(tokens)) {
    const text = token[0]
    result += escapeText(line.slice(start, token.index))
    start = token.index + text.length
    const kind = text.startsWith('//')
      ? 'comment'
      : text.startsWith('"')
        ? 'string'
        : words.includes(text)
          ? 'keyword'
          : /^\d/.test(text)
            ? 'number'
            : /^[A-Z]/.test(text)
              ? 'type'
              : line[start] === '('
                ? 'fn'
                : ''
    result += kind ? `<span class="tk-${kind}">${escapeText(text)}</span>` : escapeText(text)
  }
  return result + escapeText(line.slice(start))
}
export const codeHtml = (code: string, from = 1) =>
  code
    .trimEnd()
    .split('\n')
    .map((line, i) => `<span class="line" data-line="${i + from}">${highlight(line) || ' '}</span>`)
    .join('\n')
