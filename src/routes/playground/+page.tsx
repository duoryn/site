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
import { Icon, Command } from '../../components/Common'
import { PlayControls } from '../../components/PlayControls'
import { metadata, titles } from '../../lib/site'
import sources from '../../generated/source.json'
import release from '../../generated/release.json'

export const head = metadata(
  '/playground',
  release.staticOnly
    ? 'Duoryn Playground — Edit and download code'
    : 'Duoryn Playground — Write and run code',
  release.staticOnly
    ? 'Edit Duoryn examples in your browser, save a draft and download your program to run locally.'
    : 'Try the Duoryn compiler in a local playground with code editing, standard input, diagnostics, and console output.',
)

export default function Playground() {
  return (
    <div class="wrap play-area">
      <div class="play-title">
        <h1>Playground</h1>
        <span>
          Duoryn {release.version} · <a href="/get-started#os-support">OS support</a>
        </span>
      </div>
      <div class="workspace">
        <div class="toolbar">
          <div class="tool-group">
            <pm-select id="program" label="Load example" hide-label mobile value="hello">
              <For
                each={Object.entries(titles).sort(
                  ([a], [b]) => Number(b === 'hello') - Number(a === 'hello'),
                )}
              >
                {([name, title]) => <option value={name}>{title}</option>}
              </For>
              <option value="input">Console input</option>
              <option value="new">New program</option>
            </pm-select>
            <button class="mini" id="reset" title="Restore example">
              <Icon i={rotateCcw} />
              Reset
            </button>
          </div>
          <div class="tool-group">
            {release.staticOnly ? (
              <button
                class="pm-button btn compact primary"
                id="download-source"
                title="Download main.duo (Ctrl or ⌘ + Enter)"
              >
                <Icon i={download} /> Save main.duo
              </button>
            ) : (
              <>
                <button class="mini" data-action="check">
                  <Icon i={checkCheck} />
                  Check
                </button>
                <button class="mini" data-action="explain" title="Inspect memory decisions">
                  <Icon i={layers} />
                  Explain
                </button>
                <button
                  class="pm-button btn compact primary"
                  data-action="run"
                  title="Run (Ctrl or ⌘ + Enter)"
                >
                  <Icon i={play} />
                  Run
                </button>
                <button class="pm-button btn compact secondary" id="stop" hidden>
                  <Icon i={square} />
                  Stop
                </button>
              </>
            )}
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
                <button class="icon-button" id="copy-source" aria-label="Copy program" title="Copy program">
                  <Icon i={copy} />
                </button>
                {!release.staticOnly && (
                  <button
                    class="icon-button"
                    id="download-source"
                    aria-label="Download main.duo"
                    title="Download main.duo"
                  >
                    <Icon i={download} />
                  </button>
                )}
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
          {release.staticOnly ? (
            <section class="console-pane" aria-label="Run locally">
              <div class="panel-title">
                <span>
                  <Icon i={terminal} /> Run locally
                </span>
              </div>
              <div class="local-help">
                <p>
                  Your code stays in your browser. Save <code>main.duo</code> in the folder where you unpacked
                  the <a href="/get-started#download">Duoryn compiler</a>.
                </p>
                <p>Open a terminal in that folder to check and run your program.</p>
                <Command
                  label="Check and run main.duo"
                  command={'./duoryn check main.duo\n./duoryn run main.duo'}
                />
                <p>Inspect which memory the compiler can release.</p>
                <Command label="Explain memory use" command="./duoryn explain main.duo --memory" />
                <p>
                  For an integrated console,{' '}
                  <a href="https://github.com/duoryn/site#start-locally">run the playground locally</a>.
                </p>
              </div>
            </section>
          ) : (
            <section class="console-pane" aria-label="Program console">
              <div class="panel-title">
                <span>
                  <Icon i={terminal} />
                  Console
                </span>
                <div class="tool-group">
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
                  Run the program to see its output here.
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
                  placeholder="One line per input() call"
                  rows={3}
                ></textarea>
              </label>
            </section>
          )}
        </div>
        <div class="play-bottom">
          <span id="saved" role="status">
            Local session
          </span>
          <span>Ctrl / ⌘ + Enter to {release.staticOnly ? 'save' : 'run'}</span>
        </div>
      </div>
      <noscript>Enable JavaScript to use the interactive editor.</noscript>
      {!release.staticOnly && (
        <div class="play-notes">
          <p>
            The local runner compiles and runs each program in separate sandboxes. Enter input before running.
            Programs have no access to host files, the network or child processes.
          </p>
          <p>32 KiB source · 8 KiB input · 64 KiB output · 256 MiB address space · 3 CPU seconds per phase</p>
        </div>
      )}
      <PlayControls client:load />
    </div>
  )
}
