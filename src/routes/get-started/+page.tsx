import { For } from 'fyrqo'
import { arrowRight, download, shieldCheck } from '@prismora/icons'
import { Icon, Link, Intro, Command, Try } from '../../components/Common'
import release from '../../generated/release.json'
import { DocsPage } from '../../components/DocsPage'
import { metadata } from '../../lib/site'

export const head = metadata(
  '/get-started',
  'Get started with Duoryn — Download and installation',
  'Download Duoryn for Linux, macOS or Windows from GitHub Releases. Check the package, install the compiler, start a project and set up VS Code.',
)
function PlatformCommand(p: { action: string; label: string; command: string }) {
  return (
    <div class="platform-command">
      <strong>{p.label}</strong>
      <Command label={p.action + ' · ' + p.label} command={p.command} />
    </div>
  )
}
const file = release.archive
const folder = file.replace('.tar.gz', '')
const next = [
  ['/docs/learn', 'Learn Duoryn', 'Short lessons that run in your browser.'],
  ['/docs/service', 'Build a small service', 'From an empty folder to a service under systemd.'],
  ['/docs', 'Documentation', 'The language, every operation, memory and services.'],
  ['/compare', 'Compare', 'When Duoryn fits, and when C, C++, Rust or Zig is the better choice.'],
] as const

const parts = [
  { id: 'download', label: 'Download' },
  { id: 'linux', label: 'Install on Linux' },
  { id: 'project', label: 'Start a project' },
  { id: 'editor', label: 'Set up your editor' },
  { id: 'portable', label: 'Use the portable edition' },
  { id: 'next', label: 'What next' },
]

export default function GetStarted() {
  return (
    <DocsPage path="/get-started" class="setup" headings={parts}>
      <Intro
        kicker="Get started"
        title="Run your first program."
        intro="Choose a package for your system, or try the playground in your browser."
      />
      <p class="learn-first">
        New to programming? <a href="/docs/learn">Start with the browser lessons</a> before you install
        Duoryn.
      </p>
      <section class="download-box" id="download">
        <h2>Duoryn {release.version}</h2>
        <p>Experimental release on GitHub. Every package brings all it needs, with examples.</p>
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
          <strong>Native</strong> is the full compiler for Linux with 4 KiB pages, on x86-64 and ARM64. It
          makes executables for both, and <a href="/docs/tools/programs-for-windows">programs for Windows</a>.
          It has files, workers, servers and stores, and also runs in WSL and in containers.
        </p>
        <p>
          <strong>Portable</strong> runs console programs through WebAssembly and brings its own Node.js. It
          also builds libraries for JavaScript, and programs for Linux on every system.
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
        <h2 id="linux">Install on Linux</h2>
        <p>
          Download the compiler, compare its checksum and unpack it. On ARM64 write <code>arm64</code> in
          place of <code>x86_64</code>.
        </p>
        <Command
          label="Download and unpack"
          command={`curl -fLO ${release.downloads[0]!.url}\ncurl -fLO ${release.checksum}\nsha256sum -c ${file}.sha256\ntar -xzf ${file}\ncd ${folder}\n./duoryn install "$HOME/.duoryn"`}
        />
        <p>
          The last line copies the compiler to <code>~/.duoryn/current</code>. Add this folder to your{' '}
          <code>PATH</code>, for example in <code>~/.profile</code>.
        </p>
        <Command
          label="Add Duoryn to PATH"
          command={'export PATH="$HOME/.duoryn/current:$PATH"\nduoryn --version'}
        />
        <h2 id="project">Start a project</h2>
        <Command
          label="Create, run, test and build a project"
          command={
            'duoryn new demo\nduoryn run demo\nduoryn test demo\nduoryn build demo -o demo-app\n./demo-app'
          }
        />
        <p>
          The program is in <code>demo/src/main.duo</code> and prints <code>Hello, humanity!</code>. The
          finished <code>demo-app</code> is one file of 22 KB that needs nothing else.{' '}
          <code>duoryn guide</code> prints the language on one page.
        </p>
        <h2 id="editor">Set up your editor</h2>
        <p>
          The extension for VS Code shows errors while you type, completes names, renames and formats.
          Download <a href={release.editorDownload.url}>duoryn-{release.version}.vsix</a> and install it.
        </p>
        <Command
          label="Install the VS Code extension"
          command={`code --install-extension duoryn-${release.version}.vsix`}
        />
        <p>
          The compiler has to be in the <code>PATH</code>, or set <code>duoryn.path</code>. On Windows and
          macOS open the folder in WSL, in a container or over SSH. Other editors can start the same language
          server with <code>duoryn lsp</code>.
        </p>
        <h2 id="portable">Use the portable edition</h2>
        <p>
          On Windows and macOS compare the SHA-256 of your file with its line in{' '}
          <a href={release.sums}>SHA256SUMS</a>. Replace <code>FILE</code> with its name. The packages are not
          signed with a certificate of Apple or Microsoft.
        </p>
        <PlatformCommand
          action="Verify SHA-256"
          label="Windows PowerShell"
          command="Get-FileHash -Algorithm SHA256 FILE"
        />
        <PlatformCommand action="Verify SHA-256" label="macOS" command="shasum -a 256 FILE" />
        <p>
          Extract the whole archive and open a terminal in its folder. Build a module that runs anywhere with
          Node.js 24.
        </p>
        <PlatformCommand
          action="Run and build"
          label="Windows PowerShell"
          command={
            '.\\duoryn.cmd run examples\\hello.duo\n.\\duoryn.cmd build examples\\hello.duo -o hello.mjs\n.\\runtime\\node.exe hello.mjs'
          }
        />
        <PlatformCommand
          action="Run and build"
          label="macOS"
          command={
            './duoryn run examples/hello.duo\n./duoryn build examples/hello.duo -o hello.mjs\n./runtime/node hello.mjs'
          }
        />
        <p>
          With Node.js 24 the <a href={release.moduleDownload.url}>single module</a> is enough. Run{' '}
          <code>node duoryn-{release.version}-portable.mjs run hello.duo</code>.
        </p>
        <h2 id="next">What next</h2>
        <div class="resources">
          <For each={next}>
            {([href, title, text]) => (
              <a class="box resource" href={href}>
                <span>
                  {title}
                  <Icon i={arrowRight} />
                </span>
                <p>{text}</p>
              </a>
            )}
          </For>
        </div>
      </div>
    </DocsPage>
  )
}
