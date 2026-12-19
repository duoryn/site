// Both the learning guide and the editable playground use these exact programs.
export const lessons = [
  {
    id: 'hello',
    topic: 'First program',
    title: 'Print your first line',
    intro:
      'A Duoryn program starts in a function called main. The braces hold the instructions it runs. Put text between double quotes and pass it to print to write a line in the console.',
    code: `fn main() {
    print("Hello, Duoryn!")
}`,
    output: 'Hello, Duoryn!',
    task: 'Make the console greet you by name, then print a second line.',
    hint: 'Change the text inside the quotes. Add another print("I did it!") before the closing brace.',
  },
  {
    id: 'variables',
    topic: 'Variables',
    title: 'Keep a running total',
    intro:
      'Use let for a name that keeps the same value. Use var when you need to update it. Duoryn infers the integer type from these numbers. The += operator adds to the current value.',
    code: `fn main() {
    let price = 12
    var total = price * 3
    total += 4
    print(total)
}`,
    output: '40',
    task: 'Buy five items at the same price and keep the delivery charge. The result should be 64.',
    hint: 'Change the multiplier from 3 to 5. Leave the line that adds 4 alone.',
  },
  {
    id: 'input',
    topic: 'Console input',
    title: 'Read a name',
    intro:
      'The uses clause lists the effects a function needs. Here input() reads one line of text and + joins text together. The playground fills in Ada for you. Enter input before pressing Run.',
    code: `fn main() uses input, console {
    let name = input()
    print("Welcome, " + name + "!")
}`,
    input: 'Ada',
    output: 'Welcome, Ada!',
    task: 'Read a second line and print it as the visitor’s city.',
    hint: 'Put the city below the name in Standard input. Add let city = input() and print("From " + city) inside main.',
  },
  {
    id: 'conditions',
    topic: 'Decisions',
    title: 'Choose a path',
    intro:
      'A comparison produces a Bool, either true or false. An if statement runs the first block when the comparison is true. Otherwise the else block runs.',
    code: `fn main() {
    let score = 70
    if score >= 70 {
        print("Pass")
    } else {
        print("Try again")
    }
}`,
    output: 'Pass',
    task: 'Test scores of 69 and 71. Then make 70 print Try again.',
    hint: 'A strict greater-than comparison uses >. The original >= includes a score of exactly 70.',
  },
  {
    id: 'loops',
    topic: 'Lists and loops',
    title: 'Visit every item',
    intro:
      'Square brackets make a list. A for loop gives each element a temporary name, here called minutes. The variable outside the loop keeps the total between iterations.',
    code: `fn main() {
    let walks = [12, 18, 15]
    var total = 0
    for minutes in walks {
        total += minutes
    }
    print(total)
}`,
    output: '45',
    task: 'Add a fourth walk of 10 minutes. Print both the number of walks and the new total.',
    hint: 'Put 10 at the end of the list. Use print(walks.len) before print(total). You should see 4 and 55.',
  },
  {
    id: 'functions',
    topic: 'Functions',
    title: 'Turn a calculation into a function',
    intro:
      'Name each parameter and its type inside the parentheses. Int means a whole number. The arrow declares the result type. The return statement sends the result back to the caller.',
    code: `fn cost(price: Int, count: Int) -> Int {
    return price * count
}

fn main() {
    print(cost(12, 3))
}`,
    output: '36',
    task: 'Call cost twice and print one total for three items at 12 and two items at 7.',
    hint: 'Add the returned values inside print with cost(12, 3) + cost(7, 2). The total is 50.',
  },
  {
    id: 'records',
    topic: 'Records',
    title: 'Group related values',
    intro:
      'A record gives a group of fields a name. Here the product name is Text and the price is an Int. Supply the fields in declaration order and use a dot to read one.',
    code: `record Item {
    name: Text
    price: Int
}

fn main() {
    let tea = Item { name: "Tea", price: 12 }
    print(tea.name)
    print(tea.price * 2)
}`,
    output: 'Tea\n24',
    task: 'Create a second item called Coffee at 15. Print the price of one tea and one coffee together.',
    hint: 'Use a second let binding named coffee. Add tea.price and coffee.price to get 27.',
  },
  {
    id: 'results',
    topic: 'Handling errors',
    title: 'Handle unexpected input',
    intro:
      'Text from the console might contain a number or a word. tryInt returns a Result. Use match to handle the converted value in Ok and the reason for failure in Err.',
    code: `fn main() uses input, console {
    match tryInt(input()) {
        Ok(value) { print(value * 2) }
        Err(reason) { print("Enter a whole number") }
    }
}`,
    input: '21',
    output: '42',
    task: 'Run with tea as input. Then change the error branch to show why Duoryn could not convert the input.',
    hint: 'Replace the quoted message with reason. Try a number again to confirm the Ok branch still works.',
  },
  {
    id: 'memory',
    topic: 'Memory',
    title: 'Keep just the endpoints',
    intro:
      'This loop reads all 8,192 bytes. Later code only needs the first and last positions. The compiler can release the other bytes. The retains statement checks a two-byte payload limit. Select Explain to inspect the decision.',
    code: `fn main() {
    let packet = bytes(8192, 65)
    var sum = 0
    for b in packet { sum += b }
    print(sum)
    retains packet <= 2B
    print(memoryLive())
    print(packet[0])
    print(packet[packet.len - 1])
}`,
    output: '532480\n2\n65\n65',
    task: 'Add print(packet[1]) just after the limit. Press Check to see why the two-byte contract fails, then make it pass.',
    hint: 'Three distinct positions remain. Increase the limit to 3B, run again and compare the output and the explanation.',
  },
]
