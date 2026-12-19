import { download, shieldCheck } from '@prismora/icons'
import { Icon, Link, Intro, Command, Try } from '../../components/Common'
import release from '../../generated/release.json'
import { metadata } from '../../lib/site'

const filename = release.archive
const directory = filename.replace('.tar.gz', '')
export const head = metadata(
  '/get-started',
  'Get started with Duoryn — Download and installation',
  'Check OS support, download the Duoryn compiler and verify the release. Build and run your first program and inspect its memory use.',
)
export default function GetStarted() {
  return (
    <div class="wrap inner narrow">
      <Intro
        kicker="Get started"
        title="Run your first program."
        intro="The download includes the compiler, source, standard library and examples. You can also start in the playground."
      />
      <p class="learn-first">
        New to programming? <a href="/learn">Start with the browser lessons</a> before installing Duoryn.
      </p>
      <section class="download-box" id="download">
        <h2>Duoryn {release.version}</h2>
        <h3 id="os-support">OS support</h3>
        <dl class="os-support">
          <div>
            <dt>Linux x86-64 · 4 KiB pages</dt>
            <dd>Experimental build available</dd>
          </div>
          <div>
            <dt>macOS, Windows and other targets</dt>
            <dd>No native build yet</dd>
          </div>
        </dl>
        <div class="cta">
          <a class="pm-button btn primary" href={'/downloads/' + filename} download={filename}>
            <Icon i={download} />
            Download .tar.gz
          </a>
          <Try />
        </div>
        <div class="digest">
          <a href={'/downloads/' + filename + '.sha256'} download={filename + '.sha256'}>
            <Icon i={shieldCheck} />
            Download SHA-256
          </a>
          <code>{release.digest}</code>
        </div>
      </section>
      <div class="guide">
        <h2>1. Verify and unpack</h2>
        <p>
          Save both downloads in the same directory. In that directory, run the following commands. Continue
          only if the checksum reports <code>OK</code>.
        </p>
        <Command
          label="Verify and unpack the archive"
          command={`sha256sum -c ${filename}.sha256 &&\ntar -xzf ${filename} &&\ncd ${directory}`}
        />
        <p>
          Keep <code>std/</code> beside the compiler. The release is experimental. Only compile and run
          trusted programs on your computer.
        </p>
        <h2>2. Run an example</h2>
        <Command label="Run Hello world" command={'./duoryn --version\n./duoryn run examples/hello.duo'} />
        <p>
          The last command prints <code>Hello, humanity!</code>. Try{' '}
          <a href="/playground?example=hello">editing it in the playground</a>.
        </p>
        <h2>3. Create a native application</h2>
        <Command
          label="Build a native application"
          command={
            './duoryn new demo\n./duoryn run demo\n./duoryn test demo\n./duoryn build demo -o demo-app\n./demo-app'
          }
        />
        <p>
          Edit <code>demo/src/main.duo</code> to change the program. Choose a fresh output filename for each
          build. You can run the executable without installing the compiler on the destination system.
        </p>
        <h2>4. Inspect memory decisions</h2>
        <Command
          label="Inspect memory decisions"
          command={
            './duoryn explain examples/future.duo --memory\n./duoryn simulate examples/future.duo --json'
          }
        />
        <p>
          The first command shows what the compiler can prove. The second runs the program and reports memory
          statistics on standard error.
        </p>
        <Link href="/docs" text="Read the language guide" />
      </div>
    </div>
  )
}
