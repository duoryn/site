import recorded from '../../release/mistakes.json'
import { compared, type Compared } from './results'

// What became of a program: caught by the compiler or a check, only a warning, a crash without a word,
// or nothing at all. The last three are no errors that a build or a log would show.
export type Outcome = 'caught' | 'warned' | 'crash' | 'missed'
type Program = {
  result: string
  code?: string
  compiler?: string
  message?: string
  status?: number
  output?: string | null
}
type Case = { id: string; title: string; arguments: string[]; programs: Record<Compared, Program> }

const outcome = (result: string): Outcome =>
  result === 'wrong'
    ? 'missed'
    : result.startsWith('wrong')
      ? 'warned'
      : result.startsWith('crash')
        ? 'crash'
        : 'caught'
const verdicts: Record<string, string> = {
  'not possible': 'Cannot happen',
  right: 'Right result',
  'not built': 'Refused',
  stops: 'Stops',
  crash: 'Crashes',
  wrong: 'Goes on',
}
const verdict = (result: string) =>
  result === 'wrong, warning' ? 'Warns, goes on' : verdicts[result.split(',')[0]!]!

// The name that programmers know, what the program does, and what helps in the other languages.
// Every option named here was tried with the same program.
const texts: Record<string, [name: string, about: string, elsewhere: string]> = {
  position: [
    'Position outside of a list',
    'The program reads position 3 of a list with three entries. The first position is 0.',
    'C++ has `.at()`, and with `-D_GLIBCXX_ASSERTIONS` every position is checked. In C `-fsanitize=undefined` finds this one.',
  ],
  overflow: [
    'Integer overflow',
    'The program adds 1 to the largest number that 64 bits can hold.',
    'A Rust release stops too when it is built with `-C overflow-checks=on`, as a debug build always does. `checked_add` returns an `Option`. In C and C++ `-fsanitize=undefined` finds it.',
  ],
  narrow: [
    '300 stored in a byte',
    'The program stores 300 in a byte, which ends at 255.',
    'In Rust `as` cuts the number off by design, and `u8::try_from` returns an error instead. C and C++ warn with `-Wconversion`.',
  ],
  freed: [
    'Use after free',
    'The program gives the memory of a name back, stores another name and then prints the first one.',
    'In C and C++ `-fsanitize=address` finds it while the program is tested. A debug build of Zig goes on too.',
  ],
  missing: [
    'Missing value',
    'The program asks a map for user 2, who does not exist, and prints the name.',
    'In C++ `users[…]` adds an empty user. `find` and `at` do not.',
  ],
  state: [
    'Forgotten enum case',
    'Orders got the new state Sent. The function that names the states was not changed.',
    '`-Werror=switch` makes an error of the warning in C and C++.',
  ],
  field: [
    'Forgotten field',
    'An order has a price now. The place that creates one does not set it.',
    '`-Werror=missing-field-initializers` makes an error of the warning in C++. GCC gives none for this form in C.',
  ],
  failure: [
    'Ignored failure',
    'The program renames a file that does not exist and then reports success.',
    '`-D warnings` makes an error of the warning in Rust. C++ throws an exception, so the program stops.',
  ],
  copy: [
    'Copy that changes the original',
    'The program changes a copy of a price list and then prints the first price of the original.',
    'C and Zig copy the pointer to the prices, not the prices. A real copy needs a call, such as `clone` in Zig. Rust moves the list, so the old name is gone.',
  ],
  threads: [
    'Data race',
    'Two threads add 1 to the same number, ten million times each.',
    'In C and C++ `-fsanitize=thread` finds it while the program is tested. An atomic number or a lock repairs it in all four.',
  ],
  access: [
    'Hidden file access',
    'A function that writes a greeting also reads a file. The greeting is right, but nobody who calls the function learns of the file.',
    'C, C++ and Rust have no rule for this. In Zig a function gets `io` as a parameter by custom. This one goes around it.',
  ],
  endless: [
    'Endless recursion',
    'A function calls itself on every path.',
    'All five end the program at the latest when the stack is full. Duoryn sees this one before it runs. One that calls itself too often for another reason stops with a message.',
  ],
  hidden: [
    'Shadowed variable',
    'The program wants to change a name and declares a second one with the same name.',
    'C and C++ warn with `-Wshadow`. In Rust a second variable of the same name is common and often useful, so the compiler says nothing. Clippy has rules for it that are off at first.',
  ],
  compare: [
    '== in place of =',
    'The program should set the retries to 0. It compares them with 0 and drops the answer.',
    '`-D warnings` in Rust and `-Werror=unused-value` in C and C++ make an error of the warning.',
  ],
  forgotten: [
    'Unused result',
    'The program calculates a reduced price and then prints the old one.',
    '`-D warnings` in Rust and `-Werror=unused-variable` in C and C++ make an error of the warning.',
  ],
}
export const mistakes = (recorded as Case[]).map(({ id, arguments: values, programs }) => {
  const [name, about, elsewhere] = texts[id]!
  return {
    id,
    name,
    about,
    elsewhere,
    values,
    programs: Object.fromEntries(
      compared.map((language) => [
        language,
        {
          ...programs[language],
          outcome: outcome(programs[language].result),
          verdict: verdict(programs[language].result),
        },
      ]),
    ) as Record<Compared, Program & { outcome: Outcome; verdict: string }>,
  }
})
export type Mistake = (typeof mistakes)[number]
const count = (language: Compared, ...outcomes: Outcome[]) =>
  mistakes.filter(({ programs }) => outcomes.includes(programs[language].outcome)).length
// The program was built and runs on as if nothing was wrong. A warning is no error.
export const goesOn = (language: Compared) => count(language, 'warned', 'missed')
export const warned = (language: Compared) => count(language, 'warned')
