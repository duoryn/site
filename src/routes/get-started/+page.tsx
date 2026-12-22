import { For } from 'fyrqo'
import { download, shieldCheck } from '@prismora/icons'
import { Icon, Link, Intro, Command, Try } from '../../components/Common'
import release from '../../generated/release.json'
import { metadata } from '../../lib/site'

export const head = metadata(
  '/get-started',
  'Get started with Duoryn — Download and installation',
  'Download Duoryn for Linux, macOS or Windows from GitHub Releases. Check the package, run your first program and inspect its memory use.',
)
function PlatformCommand(p: { action: string; label: string; command: string }) {
  return (
    <div class="platform-command">
      <strong>{p.label}</strong>
      <Command label={p.action + ' · ' + p.label} command={p.command} />
    </div>
  )
}

export default function GetStarted() {
  return (
    <div class="wrap inner narrow">
      <Intro
        kicker="Get started"
        title="Run your first program."
        intro="Choose a package for your system or try the playground in your browser."
      />
      <p class="learn-first">
        New to programming? <a href="/learn">Start with the browser lessons</a> before installing Duoryn.
      </p>
      <section class="download-box" id="download">
        <h2>Duoryn {release.version}</h2>
        <p>
          Experimental downloads from GitHub Releases. Each platform archive includes a runtime and examples.
        </p>
        <h3 id="os-support">OS support</h3>
        <dl class="os-support">
          <For each={release.downloads}>
            {(item) => (
              <div>
                <dt>{item.name}</dt>
                <dd>
                  <a
                    href={item.url}
                    aria-label={'Download Duoryn for ' + item.name + ' · ' + item.edition + ' ' + item.format}
                  >
                    <Icon i={download} />
                    {item.edition} {item.format}
                  </a>
                </dd>
              </div>
            )}
          </For>
        </dl>
        <p>
          <strong>Native</strong> runs on Linux x86-64 with 4 KiB pages. It builds native applications and
          supports files, workers, servers and databases.
        </p>
        <p>
          <strong>Portable</strong> runs single-file console programs through WebAssembly. It includes Node.js
          and can build runnable JavaScript modules. Source files can be up to 32 KiB.
        </p>
        <div class="cta">
          <a class="pm-button btn primary" href={release.releasePage}>
            View GitHub release
          </a>
          <Try />
        </div>
        <div class="digest">
          <a href={release.sums}>
            <Icon i={shieldCheck} /> SHA-256 checksums for all files
          </a>
        </div>
      </section>
      <div class="guide">
        <h2>1. Verify and unpack</h2>
        <p>
          Compare your file’s SHA-256 with the matching line in <a href={release.sums}>SHA256SUMS</a>. Replace{' '}
          <code>FILE</code> with the downloaded filename. The experimental packages are unsigned.
        </p>
        <PlatformCommand
          action="Verify SHA-256"
          label="Windows PowerShell"
          command="Get-FileHash -Algorithm SHA256 FILE"
        />
        <PlatformCommand action="Verify SHA-256" label="macOS" command="shasum -a 256 FILE" />
        <PlatformCommand action="Verify SHA-256" label="Linux" command="sha256sum FILE" />
        <p>
          If the hashes match, extract the entire archive. Keep its files together. Open a terminal in the
          extracted folder and run only trusted programs.
        </p>
        <h2>2. Run an example</h2>
        <PlatformCommand
          action="Run Hello world"
          label="Windows PowerShell"
          command={'.\\duoryn.cmd --version\n.\\duoryn.cmd run examples\\hello.duo'}
        />
        <PlatformCommand
          action="Run Hello world"
          label="Linux and macOS"
          command={'./duoryn --version\n./duoryn run examples/hello.duo'}
        />
        <p>
          The last command prints <code>Hello, humanity!</code>. Try{' '}
          <a href="/playground?example=hello">editing it in the playground</a>.
        </p>
        <h2>3. Build an application</h2>
        <p>
          The portable edition bundles your compiled program and its WebAssembly host in one module. Run it
          with the included runtime or Node.js 24.
        </p>
        <PlatformCommand
          action="Build an application"
          label="Windows PowerShell"
          command={'.\\duoryn.cmd build examples\\hello.duo -o hello.mjs\n.\\runtime\\node.exe hello.mjs'}
        />
        <PlatformCommand
          action="Build an application"
          label="macOS and Linux ARM64"
          command={'./duoryn build examples/hello.duo -o hello.mjs\n./runtime/node hello.mjs'}
        />
        <p>
          Already using Node.js 24? Download the <a href={release.moduleDownload.url}>portable CLI module</a>{' '}
          by itself and run <code>node duoryn-{release.version}-portable.mjs run hello.duo</code> with your
          own file.
        </p>
        <p>The Linux x86-64 edition creates a standalone native executable.</p>
        <PlatformCommand
          action="Build an application"
          label="Linux x86-64"
          command={
            './duoryn new demo\n./duoryn run demo\n./duoryn test demo\n./duoryn build demo -o demo-app\n./demo-app'
          }
        />
        <h2>4. Inspect memory decisions</h2>
        <p>
          Use <code>explain</code> to see what the compiler can prove about memory use.
        </p>
        <PlatformCommand
          action="Explain memory use"
          label="Windows PowerShell"
          command={'.\\duoryn.cmd explain examples\\future.duo --memory'}
        />
        <PlatformCommand
          action="Explain memory use"
          label="Linux and macOS"
          command={'./duoryn explain examples/future.duo --memory'}
        />
        <Link href="/docs" text="Read the language guide" />
      </div>
    </div>
  )
}
