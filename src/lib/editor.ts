import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
} from '@codemirror/view'
import { EditorState } from '@codemirror/state'
import { history, historyKeymap, defaultKeymap, indentWithTab } from '@codemirror/commands'
import {
  StreamLanguage,
  syntaxHighlighting,
  HighlightStyle,
  bracketMatching,
  indentUnit,
} from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
import { longQuote, words } from './code'

const language = StreamLanguage.define({
  name: 'duoryn',
  // Whether the line starts inside a text over several lines.
  startState: () => ({ open: false }),
  token(stream, state) {
    if (state.open) {
      if (stream.skipTo(longQuote)) {
        stream.match(longQuote)
        state.open = false
      } else stream.skipToEnd()
      return 'string'
    }
    if (stream.eatSpace()) return null
    if (stream.match('//')) {
      stream.skipToEnd()
      return 'comment'
    }
    if (stream.match(longQuote)) {
      state.open = true
      return 'string'
    }
    if (stream.match(/^"(?:\\.|[^"\\])*"?/)) return 'string'
    if (stream.match(/^\d+(\.\d+)?(e[+-]?\d+|KiB|MiB|B)?/)) return 'number'
    if (stream.match(/^[\w_]+/)) {
      if (words.includes(stream.current())) return 'keyword'
      if (/^[A-Z]/.test(stream.current())) return 'typeName'
      if (stream.match(/^\s*\(/, false)) return 'functionName'
      return null
    }
    stream.next()
    return null
  },
  tokenTable: { functionName: t.function(t.variableName) },
})
const colors = HighlightStyle.define([
  { tag: t.comment, class: 'tk-comment' },
  { tag: t.string, class: 'tk-string' },
  { tag: t.number, class: 'tk-number' },
  { tag: t.keyword, class: 'tk-keyword' },
  { tag: t.typeName, class: 'tk-type' },
  { tag: t.function(t.variableName), class: 'tk-fn' },
])

export function editor(parent: HTMLElement, initial: string, save: (code: string) => void, run: () => void) {
  const state = (doc: string) =>
    EditorState.create({
      doc,
      extensions: [
        EditorView.contentAttributes.of({
          'aria-label': 'Duoryn source',
          spellcheck: 'false',
          autocapitalize: 'off',
          autocorrect: 'off',
          'aria-multiline': 'true',
        }),
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        drawSelection(),
        bracketMatching(),
        history(),
        EditorView.lineWrapping,
        indentUnit.of('    '),
        keymap.of([
          {
            key: 'Mod-Enter',
            run: () => {
              run()
              return true
            },
          },
          indentWithTab,
          ...defaultKeymap,
          ...historyKeymap,
        ]),
        language,
        syntaxHighlighting(colors),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) save(update.state.doc.toString())
        }),
      ],
    })
  parent.replaceChildren()
  const view = new EditorView({ state: state(initial), parent })
  return {
    set: (doc: string) => view.setState(state(doc)),
    goto(line: number) {
      if (line <= 0 || line > view.state.doc.lines) return
      const { from, to } = view.state.doc.line(line)
      view.dispatch({ selection: { anchor: from, head: to }, scrollIntoView: true })
      view.focus()
    },
    destroy: () => view.destroy(),
  }
}
