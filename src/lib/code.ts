export const escapeText = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const words = (
  'as break const continue else enum false fn for if in let match noalloc none peak private record ' +
  'retains return test true use uses var while'
).split(' ')
// A text over several lines starts and ends with three quotes.
export const longQuote = '"""'
const tokens = /\/\/.*|"""|"(?:[^"\\]|\\.)*"|\b(?:\d+(?:\.\d+)?(?:e[+-]?\d+|KiB|MiB|B)?|[a-zA-Z_]\w*)\b/g
const mark = (kind: string, text: string) =>
  kind ? `<span class="tk-${kind}">${escapeText(text)}</span>` : escapeText(text)

// Returns the marked line and whether a long text is still open behind it.
function highlightLine(line: string, open: boolean): [string, boolean] {
  let start = 0
  let result = ''
  if (open) {
    const end = line.indexOf(longQuote)
    if (end < 0) return [mark('string', line), true]
    start = end + longQuote.length
    result = mark('string', line.slice(0, start))
  }
  tokens.lastIndex = start
  for (let token = tokens.exec(line); token; token = tokens.exec(line)) {
    let text = token[0]
    result += escapeText(line.slice(start, token.index))
    if (text === longQuote) {
      const end = line.indexOf(longQuote, token.index + longQuote.length)
      if (end < 0) return [result + mark('string', line.slice(token.index)), true]
      text = line.slice(token.index, end + longQuote.length)
      tokens.lastIndex = end + longQuote.length
    }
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
    result += mark(kind, text)
  }
  return [result + escapeText(line.slice(start)), false]
}
export const highlight = (line: string) => highlightLine(line, false)[0]
export function codeHtml(code: string, from = 1) {
  let open = false
  return code
    .trimEnd()
    .split('\n')
    .map((line, i) => {
      const [html, next] = highlightLine(line, open)
      open = next
      // A line that wraps goes on two characters to the right of its start.
      const indent = Math.min(line.length - line.trimStart().length, 8)
      const style = indent ? ` style="--in:${indent}ch"` : ''
      return `<span class="line" data-line="${i + from}"${style}>${html || ' '}</span>`
    })
    .join('\n')
}
