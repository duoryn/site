import '../../styles/tables.css'
import '../../styles/illustrations.css'
import '../../styles/figures.css'
import { For, type JSX } from 'fyrqo'
import { moveHorizontal } from '@prismora/icons'
import { Command, Icon, Intro, Link } from '../../components/Common'
import { programs, ServiceChart, SpeedChart } from '../../components/Bench'
import { Motion } from '../../components/Motion'
import { decimal, languages, measured, measuredOn, serverKeys, servers, whole } from '../../lib/results'
import { benchmarkSource, metadata } from '../../lib/site'
import records from '../../../release/examples.json'

export const head = metadata(
  '/benchmarks',
  'Duoryn benchmarks — C, C++, Rust and Zig',
  'See how fast a small web service answers in Duoryn, C++, Rust, Zig and nginx, how much memory it needs and how long a build takes.',
)

const { speed, areas, people, work, build, server, memory, machine } = languages
const versions = machine.versions

function Table(p: { id: string; title: string; columns: string[]; children: JSX.Element }) {
  return (
    <div class="table-wrap pm-table-wrap" tabindex="0" role="region" aria-labelledby={'caption-' + p.id}>
      <table class="pm-table" data-hover="">
        <caption id={'caption-' + p.id}>
          <span>
            {p.title}
            <span class="scroll-hint" aria-hidden="true">
              <Icon i={moveHorizontal} />
              Scroll
            </span>
          </span>
        </caption>
        <thead>
          <tr>
            <For each={p.columns}>{(name) => <th scope="col">{name}</th>}</For>
          </tr>
        </thead>
        <tbody>{p.children}</tbody>
      </table>
    </div>
  )
}
function Row(p: { name: string; cells: (string | undefined)[] }) {
  return (
    <tr>
      <th scope="row">{p.name}</th>
      <For each={p.cells}>{(cell) => <td>{cell ?? '–'}</td>}</For>
    </tr>
  )
}

const tasks = {
  'write-json': 'Write 10,000 records as JSON',
  'read-json': 'Read and check them again',
  'count-words': 'Count 200,000 words',
  'sort-numbers': 'Sort 200,000 numbers',
  'sort-records': 'Sort 10,000 records by name',
  sha256: 'SHA-256 of 1 MiB',
  gzip: 'Compress the JSON with gzip',
} satisfies Record<keyof typeof work.milliseconds, string>
const builds = [
  ['Check only', 'check'],
  ['Program for tests', 'program for tests'],
  ['Finished program', 'finished program'],
] as const
const built = ['Duoryn', 'C++', 'Rust', 'Zig'] as const
// Duoryn has one kind of build, so its finished program is also the one for tests.
const milliseconds = (language: (typeof built)[number], step: (typeof builds)[number][1]) => {
  const name = language === 'Duoryn' && step === 'program for tests' ? 'finished program' : step
  return whole(build.after_a_change[`${language}: ${name}` as keyof typeof build.after_a_change].ms)
}
const payload = (n: number) =>
  n > 67108864 ? '64 MiB + ' + (n - 67108864) + ' B' : n === 67108864 ? '64 MiB' : n + ' B'
const mean = speed.duoryn_compared_with
// Such as "0.95 times as long as C, and as long as Zig".
const compareTimes = (names: readonly (keyof typeof mean)[]) => {
  const groups = new Map<string, string[]>()
  for (const name of names) {
    const ratio = decimal(mean[name], 2)
    groups.set(ratio, [...(groups.get(ratio) ?? []), name.replace(', checked', '')])
  }
  return Array.from(groups, ([ratio, same]) => {
    const languages = same.length > 1 ? same.slice(0, -1).join(', ') + ' and ' + same.at(-1) : same[0]
    return (ratio === '1.00' ? '' : ratio + ' times ') + 'as long as ' + languages
  }).join(', and ')
}
const measuredPrograms = ['Duoryn', 'C', 'C++', 'Rust', 'Zig', 'Rust, checked', 'Zig, checked'] as const

export default function Benchmarks() {
  return (
    <div class="wrap inner">
      <Intro
        kicker="Benchmarks"
        title="Measured side by side."
        intro="One small web service, eight programs and the work of a typical service. All ran on the same machine in the same hour, and every program checks its answers."
      />
      <div class="cards">
        <ServiceChart />
        <SpeedChart />
      </div>
      <Motion client:load />
      <div class="guide bench">
        <h2 id="the-same-small-web-service">The same small web service</h2>
        <p>
          <code>GET /search?q=hello</code> answers with a JSON object of four fields. The server has four
          processors and the load generator eight others. 64 clients ask again as soon as they have an answer.
          nginx sends the answer from its configuration, so it shows what HTTP alone costs in C.
        </p>
        <Table
          id="service"
          title="One connection for many requests"
          columns={['Server', 'Requests/s', 'Half within (µs)', '99 % within (µs)', '99.9 % within (µs)']}
        >
          <For each={serverKeys}>
            {(name) => {
              const row = server.reuse[name]
              return (
                <Row
                  name={servers[name]}
                  cells={[whole(row.rps), whole(row.p50), whole(row.p99), whole(row.p999)]}
                />
              )
            }}
          </For>
        </Table>
        <Table
          id="connections"
          title="A new connection for each request"
          columns={['Server', 'Requests/s', 'Half within (µs)', '99 % within (µs)', '99.9 % within (µs)']}
        >
          <For each={serverKeys}>
            {(name) => {
              const row = server.close[name]
              return (
                <Row
                  name={servers[name]}
                  cells={[whole(row.rps), whole(row.p50), whole(row.p99), whole(row.p999)]}
                />
              )
            }}
          </For>
        </Table>
        <h3 id="memory">Memory and start</h3>
        <p>
          The memory counts the data of all processes and what the kernel holds for them, without cached
          files.
        </p>
        <Table
          id="memory"
          title="Four workers"
          columns={[
            'Server',
            'Start (ms)',
            'After 15,000 requests (MiB)',
            'With 1,000 waiting clients (MiB)',
            'Processor in 6 idle seconds (ms)',
          ]}
        >
          <For each={serverKeys}>
            {(name) => {
              const row = memory[name]
              return (
                <Row
                  name={servers[name]}
                  cells={[
                    decimal(row['start ms']),
                    decimal(row['MiB after 15,000 requests']),
                    decimal(row['MiB with 1,000 waiting clients']),
                    whole(row['CPU ms in 6 idle seconds']),
                  ]}
                />
              )
            }}
          </For>
        </Table>
        <h2 id="speed-of-small-programs">Eight small programs</h2>
        <p>
          On average Duoryn takes {compareTimes(['C', 'C++', 'Rust', 'Zig'])}. It is quick where a program
          builds many small objects, and slower where it changes decimals in records.
        </p>
        <p>
          <em>Checked</em> programs also stop when a sum gets too large, and in Zig at a wrong position, as
          Duoryn always does. Compared with them Duoryn takes{' '}
          {compareTimes(['Rust, checked', 'Zig, checked'])}. Zig's checked programs also use an allocator that
          looks for mistakes, which costs time in the program with many small objects.
        </p>
        <Table
          id="programs"
          title="Eight programs, in milliseconds on one processor"
          columns={['Program', ...measuredPrograms]}
        >
          <For each={programs}>
            {([key, name]) => {
              const row = speed.programs[key]
              return <Row name={name} cells={measuredPrograms.map((language) => decimal(row[language].ms))} />
            }}
          </For>
        </Table>
        <h2 id="everyday-work">Everyday work, compared with Rust</h2>
        <p>
          {Object.keys(areas.areas).length} kinds of work that programs do all the time, written the same way
          in both languages. On average (geometric mean) Duoryn takes{' '}
          {decimal(areas.duoryn_compared_with_rust, 2)} times as long as Rust. It is quicker at sorting, trees
          and calls, and slower where a text is split into many small ones and where a record of a list is
          changed in place.
        </p>
        <Table
          id="areas"
          title="Everyday work, in milliseconds on one processor"
          columns={['Work', 'Duoryn', 'Rust', 'Duoryn / Rust']}
        >
          <For each={Object.entries(areas.areas).sort(([, a], [, b]) => a.times - b.times)}>
            {([name, row]) => (
              <Row
                name={name[0]!.toUpperCase() + name.slice(1)}
                cells={[decimal(row.Duoryn), decimal(row.Rust), decimal(row.times, 2)]}
              />
            )}
          </For>
        </Table>
        <p>
          The same for a list of 100,000 records with texts in them, such as the people of an address book. On
          average Duoryn takes {decimal(people.duoryn_compared_with_rust, 2)} times as long as Rust. A list of
          those that fit or of the names shares the texts with the first list, where the Rust program copies
          them.
        </p>
        <Table
          id="people"
          title="A list of records with texts, in milliseconds on one processor"
          columns={['Work', 'Duoryn', 'Rust', 'Duoryn / Rust']}
        >
          <For each={Object.entries(people.areas).sort(([, a], [, b]) => a.times - b.times)}>
            {([name, row]) => (
              <Row
                name={name[0]!.toUpperCase() + name.slice(1)}
                cells={[decimal(row.Duoryn), decimal(row.Rust), decimal(row.times, 2)]}
              />
            )}
          </For>
        </Table>
        <h2 id="work-of-a-typical-service">Work of a typical service</h2>
        <p>
          C++ uses glaze, OpenSSL and zlib, Rust serde_json, sha2 and flate2. Zig and Duoryn use what comes
          with them. The compressed results have {whole(work.gzip_bytes.Duoryn)} bytes in Duoryn,{' '}
          {whole(work.gzip_bytes['C++'])} in C++, {whole(work.gzip_bytes.Rust)} in Rust and{' '}
          {whole(work.gzip_bytes.Zig)} in Zig.
        </p>
        <Table id="work" title="Typical work, in milliseconds on one processor" columns={['Work', ...built]}>
          <For each={Object.entries(tasks)}>
            {([key, name]) => {
              const row = work.milliseconds[key as keyof typeof tasks]
              return <Row name={name} cells={built.map((language) => decimal(row[language], 2))} />
            }}
          </For>
        </Table>
        <h2 id="from-a-change-to-a-finished-program">From a change to a finished program</h2>
        <p>
          One text in the service changes, then it is checked or built again. With link-time optimization
          across all crates, which the measured Rust service uses, a build takes{' '}
          {decimal(build.after_a_change['Rust: finished program, LTO'].ms / 1000)} seconds. The sizes leave
          out debug information. The C++ program also loads{' '}
          {whole((build.size['C++']['with shared libraries'] - build.size['C++'].bytes) / 1e6)} MB of shared
          libraries.
        </p>
        <Table id="build" title="Milliseconds after a small change" columns={['Step', ...built]}>
          <For each={builds}>
            {([name, step]) => (
              <Row name={name} cells={built.map((language) => milliseconds(language, step))} />
            )}
          </For>
          <Row
            name="Size of the program (KB)"
            cells={built.map((language) => whole(build.size[language].bytes / 1000))}
          />
        </Table>
        <h2 id="packet">A packet of 64 MiB</h2>
        <p>
          A program computes the checksum of a packet and later needs its first and last byte. We stopped it
          at four points. <a href="/docs/overview">How Duoryn works</a> explains what happens in between.
        </p>
        <Table
          id="packet"
          title="Data and memory of the process"
          columns={['Point', 'Data', 'Process (KiB)']}
        >
          <For each={records.phases}>
            {({ label, liveBytes, rssKib }) => (
              <Row name={label} cells={[payload(liveBytes), whole(rssKib)]} />
            )}
          </For>
        </Table>
        <h2 id="method">How we measured</h2>
        <p>
          A virtual machine with {measured} on {measuredOn}. Duoryn {versions.Duoryn.split(' ')[1]}, GCC{' '}
          {versions.C.split(' ').at(-1)} with -O2 for C and C++, Rust {versions.Rust.split(' ')[1]} as a
          release, Zig {versions.Zig} with ReleaseFast and{' '}
          {versions.nginx.replace('nginx version: ', '').split(' ')[0]!.replace('/', ' ')}. The libraries are
          Drogon 1.9.11, glaze 7.0.2, OpenSSL and zlib for C++, axum 0.8 for Rust and httpz for Zig.
        </p>
        <p>
          The programs ran nine times in random order on one processor, and the tables show the median with
          start and output. Each server ran three times for four seconds after two seconds of warm-up, in a
          network of its own. The programs are short and written the usual way for each language. Somebody who
          knows a language well can make most of them quicker, and other machines give other numbers.
        </p>
        <p>
          How servers in Duoryn hold out for 24 hours is a test of its own,{' '}
          <a href="/docs/production#a-day-under-load">a day under load</a>.
        </p>
        <p>
          The <a href={benchmarkSource}>programs, the script and its options</a> are public. You need Linux,
          GCC with the C++ libraries, Rust with Cargo and Zig 0.17. nginx is optional.
        </p>
        <h2 id="repeat-the-measurements">Repeat the measurements</h2>
        <Command
          label="Repeat the measurements"
          command={
            'git clone https://github.com/duoryn/benchmarks\ncd benchmarks\nDUORYN=/path/to/duoryn python3 -B run.py mistakes speed areas people work build server memory'
          }
        />
        <Link href="/data/languages.json" text="All numbers of this page as JSON" diagonal />
        <p>
          <Link href="/compare" text="Compare how the languages work inside" />
        </p>
      </div>
    </div>
  )
}
