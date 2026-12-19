import { For } from 'fyrqo'
import { arrowUpRight } from '@prismora/icons'
import { Command, Intro, Icon, Copy, Try } from '../../components/Common'
import { metadata } from '../../lib/site'
import release from '../../generated/release.json'

const context = `Write a single-file Duoryn ${release.version} program.
Check the current OS support in the release metadata before suggesting a native build.
Read the supplied language guide and examples. Start with fn main().
Use only supported modules. Declare effects explicitly when needed.
Explain any retention limits and flag uncertain assumptions.
Check the result with ./duoryn check main.duo --json.
Inspect ./duoryn explain main.duo --memory --json for allocation decisions.
Ask me before running any generated code on my machine.`
const resources = [
  ['Language context', '/llms-full.txt', 'Learning path, reference guides and examples with their outputs.'],
  ['Resource index', '/llms.txt', 'A compact list of references and compiler commands.'],
  ['Release metadata', '/duoryn.json', 'Version, platform, checksum, source links and outputs.'],
  ['Compiler evidence', '/data/examples.json', 'Memory decisions, measurements and example output.'],
]
export const head = metadata(
  '/ai',
  'Duoryn for AI assistants — Prompts and language reference',
  'Ground your coding assistant in versioned Duoryn reference files, compiler diagnostics and verified output.',
)
export default function AI() {
  return (
    <div class="wrap inner">
      <Intro
        kicker="For AI"
        title="Give your assistant the language."
        intro="Attach the language context to a conversation or let a local agent read the Markdown and JSON files directly."
      />
      <div class="resources">
        <For each={resources}>
          {(r) => (
            <a class="box resource" href={r[1]}>
              <span>
                {r[0]}
                <Icon i={arrowUpRight} />
              </span>
              <p>{r[2]}</p>
              <code>{r[1]}</code>
            </a>
          )}
        </For>
      </div>
      <div class="guide narrow">
        <h2>Start a coding session</h2>
        <p>
          Attach <a href="/llms-full.txt">llms-full.txt</a>, copy this prompt and describe what you want to
          build. The <a href="/docs/overview.md">short guide to how Duoryn works</a> includes the measurements
          and a memory contract to check.
        </p>
        <div class="context box">
          <pre>{context}</pre>
          <Copy value={context} label="Copy prompt" />
        </div>
        <h2>Read the compiler’s response</h2>
        <Command
          label="Request JSON diagnostics"
          command={'./duoryn check main.duo --json\n./duoryn explain main.duo --memory --json'}
        />
        <p>
          Errors include a stable code, a file, a one-based line and a UTF-8 byte column. A null retention
          bound means the compiler could not prove a finite limit. Review the{' '}
          <a href="/docs#memory">memory guide</a> before changing a contract.
        </p>
        <h2>Try one neuron</h2>
        <p>
          Use a list of inputs, a dot product and a ReLU activation to compute a prediction. Change the
          weights and check the result.
        </p>
        <div class="cta">
          <Try sample="ai" />
        </div>
      </div>
    </div>
  )
}
