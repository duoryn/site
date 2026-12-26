import '../../styles/play.css'
import {
  checkCheck,
  download,
  fileCode,
  play,
  rotateCcw,
  terminal,
  square,
  layers,
  trash2,
  keyboard,
  copy,
} from '@prismora/icons'
import { For } from 'fyrqo'
import { Icon } from '../../components/Common'
import { PlayControls } from '../../components/PlayControls'
import { metadata, titles } from '../../lib/site'
import { lessons } from '../../lib/lessons'
import sources from '../../generated/source.json'
import release from '../../generated/release.json'

// Describe what the complete programs do. Lessons use numbered topic names.
const programs = {
  hello: titles.hello,
  input: 'Greet by name',
  orders: titles.orders,
  report: titles.report,
  shop: 'Shopping total',
  results: 'Highest score',
  ai: titles.ai,
  future: 'Scan 64 MiB',
  blocks: titles.blocks,
  retention: titles.retention,
  new: 'New program',
} satisfies Record<Exclude<keyof typeof titles, 'service'> | 'input' | 'new', string>

export const head = metadata(
  '/playground',
  'Playground — Write and run Duoryn in your browser',
  'Write and run Duoryn in your browser. Try examples, read console input, check code and inspect compiler memory decisions.',
)

export default function Playground() {
  return (
    <div class="wrap play-area">
      <div class="play-title">
        <h1>Playground</h1>
        <div class="program-groups" role="group" aria-label="Program collection">
          <button aria-pressed="true" aria-controls="program">
            Examples
          </button>
          <button aria-pressed="false" aria-controls="lesson">
            Lessons
          </button>
        </div>
        <a id="guide" class="learn-back" href="/docs/learn">
          Learn Duoryn
        </a>
        <span>
          Duoryn {release.version} · {release.staticOnly ? 'WebAssembly' : 'Native'}
        </span>
      </div>
      {release.staticOnly && (
        <p>Browser stack limits vary. Deep recursion can stop earlier here than in a native build.</p>
      )}
      <For each={lessons}>
        {(lesson) => (
          <aside
            class="current-lesson"
            data-lesson={'learn-' + lesson.id}
            data-source={lesson.code}
            data-input={lesson.input ?? ''}
            hidden
          >
            <strong>Try it</strong> <span>{lesson.task}</span>
          </aside>
        )}
      </For>
      <div class="workspace" data-worker={release.worker}>
        <div class="toolbar">
          <div class="tool-group">
            <pm-select id="program" label="Load example" hide-label mobile value="hello">
              <For each={Object.entries(programs)}>
                {([name, title]) => <option value={name}>{title}</option>}
              </For>
            </pm-select>
            <pm-select
              id="lesson"
              label="Load lesson"
              hide-label
              mobile
              value={'learn-' + lessons[0]!.id}
              hidden
            >
              <For each={lessons}>
                {(lesson, i) => (
                  <option value={'learn-' + lesson.id}>
                    {i + 1} · {lesson.topic}
                  </option>
                )}
              </For>
            </pm-select>
            <button
              class="mini"
              id="reset"
              aria-haspopup="dialog"
              aria-controls="reset-dialog"
              title="Restore original code and input"
            >
              <Icon i={rotateCcw} />
              Reset
            </button>
          </div>
          <div class="tool-group">
            <button class="mini" data-action="check">
              <Icon i={checkCheck} />
              Check
            </button>
            <button class="mini" data-action="explain" title="Inspect memory decisions">
              <Icon i={layers} />
              Explain
            </button>
            <button class="pm-button btn compact primary" data-action="run" title="Run (Ctrl or ⌘ + Enter)">
              <Icon i={play} />
              Run
            </button>
            <button class="pm-button btn compact secondary" id="stop" hidden>
              <Icon i={square} />
              Stop
            </button>
          </div>
        </div>
        <div class="panes">
          <section class="source-pane" aria-label="Editor">
            <div class="panel-title">
              <span>
                <Icon i={fileCode} />
                main.duo
              </span>
              <div class="tool-group">
                <a class="pane-jump" href="#stdin">
                  Input ↓
                </a>
                <button class="icon-button" id="copy-source" aria-label="Copy program" title="Copy program">
                  <Icon i={copy} />
                </button>

                <button
                  class="icon-button"
                  id="download-source"
                  aria-label="Download main.duo"
                  title="Download main.duo"
                >
                  <Icon i={download} />
                </button>
              </div>
            </div>
            <div id="editor">
              <textarea
                aria-label="Duoryn source"
                id="plain"
                spellcheck="false"
                autocapitalize="off"
                autocorrect="off"
                autocomplete="off"
              >
                {sources.hello}
              </textarea>
            </div>
          </section>
          <section class="console-pane" aria-label="Program console">
            <div class="panel-title">
              <span>
                <Icon i={terminal} />
                Console
              </span>
              <div class="tool-group">
                <a class="pane-jump" href="#editor">
                  Code ↑
                </a>
                <button class="icon-button" id="copy-output" aria-label="Copy output" title="Copy output">
                  <Icon i={copy} />
                </button>
                <button
                  class="icon-button"
                  id="clear-output"
                  aria-label="Clear console"
                  title="Clear console"
                >
                  <Icon i={trash2} />
                </button>
              </div>
            </div>
            <div id="console" tabindex="0" role="log" aria-label="Execution log">
              <div id="command"></div>
              <pre id="stdout"></pre>
              <pre id="stderr"></pre>
              <button id="jump" hidden></button>
              <div id="status" role="status">
                Press Run to see your output here.
              </div>
            </div>
            <label class="stdin" for="stdin">
              <span>
                <Icon i={keyboard} />
                Standard input
              </span>
              <textarea
                id="stdin"
                spellcheck="false"
                placeholder="One line per readLine() call"
                rows={3}
              ></textarea>
            </label>
          </section>
        </div>
        <div class="play-bottom">
          <span id="saved" role="status">
            Local session
          </span>
          <span class="run-key">Ctrl / ⌘ + Enter to run</span>
          <span id="position" title="Where the cursor stands. Errors name the same line and column.">
            Line 1, column 1
          </span>
        </div>
      </div>
      <pm-dialog
        id="reset-dialog"
        heading="Reset this program?"
        description="This will replace your saved code and standard input with the original values and clear the console."
        size="sm"
        mobile
      >
        <button slot="footer" class="pm-button btn secondary" id="keep-edits">
          Cancel
        </button>
        <button slot="footer" class="pm-button btn primary" id="discard-edits">
          <Icon i={rotateCcw} /> Reset program
        </button>
      </pm-dialog>
      <noscript>Enable JavaScript to use the interactive editor.</noscript>
      {release.staticOnly ? (
        <div class="play-notes">
          <p>
            Duoryn compiles and runs in this tab. Type input before running. Your code stays on this device.
          </p>
          <p>
            256 KiB source · 8 KiB input · 64 KiB output · 256 MiB per WebAssembly instance · 10 seconds per
            operation
          </p>
          <p>
            For files, networking or parallel work, <a href="/get-started">install the native compiler</a>.
          </p>
        </div>
      ) : (
        <div class="play-notes">
          <p>
            The local runner compiles and runs each program in separate sandboxes. Enter input before running.
            Programs have no access to host files, the network or child processes.
          </p>
          <p>
            256 KiB source · 8 KiB input · 64 KiB output · 256 MiB address space · 3 CPU seconds per phase
          </p>
        </div>
      )}
      <PlayControls client:load />
    </div>
  )
}
