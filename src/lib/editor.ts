import {
  Decoration,
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter,
  drawSelection,
} from '@codemirror/view'
import { EditorState, StateEffect, StateField } from '@codemirror/state'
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

// The place of an error stays underlined until the program changes.
const markError = StateEffect.define<{ from: number; to: number }>()
const errorMark = StateField.define({
  create: () => Decoration.none,
  update(marks, transaction) {
    if (transaction.docChanged) return Decoration.none
    for (const effect of transaction.effects)
      if (effect.is(markError))
        return effect.value.from < effect.value.to
          ? Decoration.set(Decoration.mark({ class: 'cm-error' }).range(effect.value.from, effect.value.to))
          : Decoration.none
    return marks
  },
  provide: (field) => EditorView.decorations.from(field),
})
// The compiler counts characters, and JavaScript counts some of them twice.
export const columnOf = (before: string) => Array.from(before).length + 1
const unitsOf = (line: string, column: number) =>
  Array.from(line)
    .slice(0, column - 1)
    .join('').length

export function editor(
  parent: HTMLElement,
  initial: string,
  save: (code: string) => void,
  run: () => void,
  moved: (line: number, column: number, selected: number) => void,
) {
  const tell = ({ doc, selection }: EditorState) => {
    const { head, from, to } = selection.main
    const line = doc.lineAt(head)
    moved(
      line.number,
      columnOf(doc.sliceString(line.from, head)),
      Array.from(doc.sliceString(from, to)).length,
    )
  }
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
        errorMark,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) save(update.state.doc.toString())
          if (update.docChanged || update.selectionSet) tell(update.state)
        }),
      ],
    })
  parent.replaceChildren()
  const view = new EditorView({ state: state(initial), parent })
  tell(view.state)
  // From this column to the end of the word, or of the line when no column is known.
  function place(line: number, column?: number) {
    if (line <= 0 || line > view.state.doc.lines) return
    const { from, text } = view.state.doc.line(line)
    const at = column ? unitsOf(text, column) : text.length - text.trimStart().length
    const length = column
      ? (/^(?:[\p{L}\p{N}_]+|.)/u.exec(text.slice(at))?.[0].length ?? 0)
      : text.length - at
    // Something that is missing at the end of a line is shown at its last character.
    return length
      ? { from: from + at, to: from + at + length }
      : { from: from + Math.max(0, at - 1), to: from + at }
  }
  return {
    set(doc: string) {
      view.setState(state(doc))
      tell(view.state)
    },
    mark(line: number, column?: number) {
      const range = place(line, column)
      if (range) view.dispatch({ effects: markError.of(range) })
    },
    goto(line: number, column?: number) {
      const range = place(line, column)
      if (!range) return
      view.dispatch({ selection: { anchor: range.from }, scrollIntoView: true })
      view.focus()
    },
    destroy: () => view.destroy(),
  }
}
