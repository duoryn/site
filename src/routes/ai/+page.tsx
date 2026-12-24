import { For } from 'fyrqo'
import { arrowUpRight } from '@prismora/icons'
import { Command, Intro, Icon, Copy, Link, CodeBox } from '../../components/Common'
import { metadata } from '../../lib/site'
import { unnoticed, mistakes } from '../../lib/results'
import release from '../../generated/release.json'

const context = `Write a program in Duoryn ${release.version}.
Read the output of "duoryn guide" first, or the attached guide. Duoryn is close to Rust and TypeScript, but not the same.
Look up an operation with "duoryn guide NAME" before you use it.
Check every version with "duoryn check main.duo --all --json" and correct all errors it reports.
Give each function only the permissions it needs. Never ignore a Result.
Write a test for each rule of the task and run "duoryn test main.duo".
Format the result with "duoryn fmt main.duo".
Say what you assumed. Ask me before you run a program that writes files or uses the network.`
const resources = [
  [
    'The short guide',
    '/docs/one-page.md',
    'The language, the library and a web service on one page. The same text as duoryn guide.',
  ],
  ['Everything in one file', '/llms-full.txt', 'All guides, lessons and examples with their outputs.'],
  ['Index', '/llms.txt', 'A list of all guides, data and commands.'],
  ['Release as JSON', '/duoryn.json', 'Version, downloads, checksums, commands and links.'],
] as const
// A program with three typical slips of an assistant, and what the compiler says to them.
const wrong = `enum Plan { Free, Paid(cents: Int) }
record User { name: Text, plan: Plan = Plan.Free }

fn price(user: User) -> Int {
    return match user.plan { Paid(cents) { cents } }
}

fn load(path: Text) -> Result<User> uses files {
    let data = readFile(path)?
    return fromJson<User>(data.asText())
}

fn main() uses console, files {
    let user = load("ada.json")
    print(user.name)
    deleteFile("ada.json")
}`
const answers = [
  ['main.duo:5:12', 'E214', 'match of Plan has no arm for Free, add it or else { }'],
  [
    'main.duo:15:16',
    'E210',
    'unknown field name of Result<User>, a ? behind the call passes its failure on, getOr(value) replaces it and match handles it',
  ],
  [
    'main.duo:16:5',
    'E502',
    'nothing looks at this Result, so a failure would go unnoticed, use match, or ? to pass it on, or let _ = to ignore it',
  ],
] as const

export const head = metadata(
  '/ai',
  'Duoryn for AI assistants — Guide, prompt and checks',
  'Let an assistant write Duoryn. Give it the short guide, let the compiler answer with exact errors as JSON, and check what a function may do.',
)
export default function AI() {
  return (
    <div class="wrap inner">
      <Intro
        kicker="For AI"
        title="Let an assistant write it, and check it yourself."
        intro="The compiler carries its own guide, answers with exact errors and refuses what an assistant likes to forget. You read short programs whose permissions stand in the first line."
      />
      <div class="resources">
        <For each={resources}>
          {([title, href, text]) => (
            <a class="box resource" href={href}>
              <span>
                {title}
                <Icon i={arrowUpRight} />
              </span>
              <p>{text}</p>
              <code>{href}</code>
            </a>
          )}
        </For>
      </div>
      <div class="guide narrow">
        <h2>Start a session</h2>
        <p>
          An assistant with a terminal can read the guide of the installed version itself. In a chat attach{' '}
          <a href="/docs/one-page.md">the short guide</a>. Then paste this and describe your program.
        </p>
        <div class="context box">
          <pre>{context}</pre>
          <Copy value={context} label="Copy prompt" />
        </div>
        <h2>What the compiler answers</h2>
        <Command
          label="Ask the compiler"
          command={
            'duoryn guide\nduoryn guide dbPut\nduoryn guide E214\nduoryn check main.duo --all --json\nduoryn explain main.duo --json'
          }
        />
        <p>
          <code>guide</code> prints the short guide, or everything about one operation.{' '}
          <code>check --all</code> finds every error at once. Each one has a code, the file, the line, the
          column and a message with the cause and the repair, also for many habits from other languages.{' '}
          <code>guide E214</code> prints the chapter about one code, as in the list of{' '}
          <a href="/docs/errors">all error messages</a>.
        </p>
        <CodeBox name="main.duo" code={wrong} label="A program with three mistakes" />
        <ul class="findings" aria-label="Answers of the compiler">
          <For each={answers}>
            {([place, code, text]) => (
              <li>
                <code>{place}</code> <b>{code}</b> {text}
              </li>
            )}
          </For>
        </ul>
        <h2>Why it fits</h2>
        <ul>
          <li>
            <strong>Mistakes come to light.</strong> Of {mistakes.length} typical ones {unnoticed('Duoryn')}{' '}
            go on with a wrong result.{' '}
            <a href="/compare#what-happens-to-a-mistake">Compare with C, C++, Rust and Zig.</a>
          </li>
          <li>
            <strong>Permissions are visible.</strong> A function without <code>uses files</code> cannot read a
            file, nor can anything that it calls.
          </li>
          <li>
            <strong>One way to do it.</strong> No packages to choose and one format for all programs, so there
            is less to get wrong and less to read.
          </li>
          <li>
            <strong>A check takes 0.02 seconds.</strong> An assistant can check after every change.
          </li>
        </ul>
        <p>
          The checks help you to understand a program. They do not lock up a hostile one. Read what you run.
        </p>
        <Link href="/docs/service" text="Build a small service together" />
      </div>
    </div>
  )
}
