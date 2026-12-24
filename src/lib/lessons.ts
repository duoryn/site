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
      'Use let for a name that keeps the same value. Use var when you need to update it. Duoryn infers the integer type from these numbers. The += operator adds to the current value. A name that nothing uses does not compile, so a forgotten line shows up at once.',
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
      'The uses clause lists what a function may do. Here readLine() reads one line of text. The question mark stops the program when reading fails, and getOr names the text to use when no line is left. The + joins texts together. The playground fills in Ada for you. Enter input before pressing Run.',
    code: `fn main() uses input, console {
    let name = readLine()?.getOr("nobody")
    print("Welcome, " + name + "!")
}`,
    input: 'Ada',
    output: 'Welcome, Ada!',
    task: 'Read a second line and print it as the city of the visitor.',
    hint: 'Put the city below the name in Standard input. Add let city = readLine()?.getOr("nowhere") and print("From " + city) inside main.',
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
      'A record gives a group of fields a name. Here the product name is Text and the price is an Int. The field count has a default value, so you can leave it out. Name the fields in any order and use a dot to read one.',
    code: `record Item {
    name: Text
    price: Int
    count: Int = 1
}

fn main() {
    let tea = Item { name: "Tea", price: 12 }
    let cake = Item { count: 2, name: "Cake", price: 15 }
    print(tea.name)
    print(tea.price * tea.count + cake.price * cake.count)
}`,
    output: 'Tea\n42',
    task: 'Add a third item called Bread at 9. Include it in the total.',
    hint: 'Use another let binding named bread. Add bread.price * bread.count to get 51.',
  },
  {
    id: 'changes',
    topic: 'Changing values',
    title: 'Change one part of a value',
    intro:
      'A change starts with a var and names the part to change. Every variable holds its own value, so saved keeps the cart as it was. No other line of your program can change it behind your back. The copy shares memory with the original until one of them changes.',
    code: `record Cart {
    items: List<Text> = []
    cents: Int = 0
}

fn main() {
    var cart = Cart {}
    cart.items.push("tea")
    cart.cents += 250
    let saved = cart
    cart.items.push("cake")
    cart.items[0] = "green tea"
    print(cart.items.join(", "))
    print(saved.items.join(", "))
}`,
    output: 'green tea, cake\ntea',
    task: 'Remove the first item from cart at the end. Print how many items cart and saved have.',
    hint: 'The line cart.items.remove(0) removes the item at position 0. Print cart.items.len and saved.items.len to see 1 and 1.',
  },
  {
    id: 'enums',
    topic: 'Enums and match',
    title: 'Give every state a name',
    intro:
      'An enum lists all states that a value can have. A state can carry values of its own, such as the amount of a payment. A match picks the branch for the current state, and the compiler refuses a match that forgets one.',
    code: `enum Order {
    Open
    Paid(cents: Int)
    Sent(parcel: Text)
}

fn describe(order: Order) -> Text {
    return match order {
        Open { "waits for the payment" }
        Paid(cents) { "paid " + intText(cents) + " cents" }
        Sent(parcel) { "on its way as " + parcel }
    }
}

fn main() {
    for order in [Order.Open, Order.Paid(1250), Order.Sent("DU-7")] {
        print(describe(order))
    }
}`,
    output: 'waits for the payment\npaid 1250 cents\non its way as DU-7',
    task: 'Add the state Returned to the enum. Press Check and read which place of the program still has to handle it. Then make it compile.',
    hint: 'Put Returned { "back in the shop" } into the match. Add Order.Returned to the list in main to see it.',
  },
  {
    id: 'maps',
    topic: 'Maps',
    title: 'Count the words',
    intro:
      'A map finds a value by its key. Here the key is a word and the value is a number. getOr(word, 0) stands for the count of a word, or for zero when the word is new. keys() returns the words in the order they came in.',
    code: `fn main() {
    let text = "to be or not to be"
    var counts = emptyMap<Text, Int>()
    for word in text.split(" ") {
        counts.getOr(word, 0) += 1
    }
    for word in counts.keys().sorted() {
        print(word + " " + intText(counts[word]))
    }
}`,
    output: 'be 2\nnot 1\nor 1\nto 2',
    task: 'Print only the words that occur more than once.',
    hint: 'Put the print line into if counts[word] > 1 { }. You should see be 2 and to 2.',
  },
  {
    id: 'results',
    topic: 'Handling errors',
    title: 'Handle unexpected input',
    intro:
      'Text from the console might contain a number or a word. parseInt returns a Result. Use match to handle the converted value in Ok and the reason for failure in Err.',
    code: `fn main() uses input, console {
    match parseInt(readLine()?.getOr("")) {
        Ok(value) { print(value * 2) }
        Err(_reason) { print("Enter a whole number") }
    }
}`,
    input: '21',
    output: '42',
    task: 'Run with tea as input. Then change the error branch to show why Duoryn could not convert the input.',
    hint: 'Rename _reason to reason and print it instead of the quoted message. The underscore marks a name that nothing uses. Try a number again to confirm the Ok branch still works.',
  },
  {
    id: 'failures',
    topic: 'Passing on failures',
    title: 'Stop at the first failure',
    intro:
      'A function with several steps can fail at each of them. A question mark at the end of a line returns the error of that step to the caller. Otherwise the line gives you the value. A Result that nothing looks at does not compile.',
    code: `record Item { name: Text, price: Int }

fn parse(line: Text) -> Result<Item> {
    let parts = line.split(",")
    if parts.len != 2 { return Err("expected name,price in " + line) }
    let price = parseInt(parts[1].trim())?
    return Ok(Item { name: parts[0].trim(), price: price })
}

fn main() {
    for line in ["tea, 3", "cake, five", "bread"] {
        match parse(line) {
            Ok(item) { print(item.name + " costs " + intText(item.price)) }
            Err(reason) { print(reason) }
        }
    }
}`,
    output: 'tea costs 3\nexpected an Int, found "five"\nexpected name,price in bread',
    task: 'Refuse a negative price with a reason of your own. Test it with a fourth line.',
    hint: 'Below the line with parseInt add if price < 0 { return Err("negative price") }. Add "soap, -4" to the list.',
  },
  {
    id: 'json',
    topic: 'JSON',
    title: 'Turn JSON into records',
    intro:
      'fromJson reads JSON into your own record and returns a Result. A field with a default value may be missing in the JSON, every other field is required. toJson writes any record back. Three double quotes enclose a text over several lines, which can contain quotes.',
    code: `record Item { name: Text, cents: Int, count: Int = 1 }
record Order { id: Int, items: List<Item> }

fn main() {
    let text = """
        {"id": 7, "items": [
            {"name": "tea", "cents": 250},
            {"name": "cake", "cents": 320, "count": 2}
        ]}
        """
    match fromJson<Order>(text) {
        Ok(order) {
            print(order.items.sum(item => item.cents * item.count))
            print(toJson(order.items[0]))
        }
        Err(reason) { print(reason) }
    }
}`,
    output: '890\n{"name":"tea","cents":250,"count":1}',
    task: 'Put quotes around the number 320 and run the program again. The reason names the exact place.',
    hint: 'You should see expected Int at /items/1/cents. Positions in a list start at zero, so 1 is the second item.',
  },
  {
    id: 'permissions',
    topic: 'Permissions',
    title: 'See what a function may do',
    intro:
      'A function declares what it may do besides calculating and printing. askPrice reads the input, so it says uses input, and so does main because it calls askPrice. reduced declares nothing. You know without reading its body that it cannot open a file or use the network.',
    code: `fn reduced(cents: Int) -> Int {
    return cents * 90 / 100
}

fn askPrice() -> Result<Int> uses input {
    return parseInt(readLine()?.getOr(""))
}

fn main() uses input, console {
    match askPrice() {
        Ok(cents) { print(reduced(cents)) }
        Err(reason) { print(reason) }
    }
}`,
    input: '1000',
    output: '900',
    task: 'Let reduced read the percentage with readLine(). Press Check. The compiler refuses it and names the missing permission.',
    hint: 'Try let percent = parseInt(readLine().getOr(None).getOr("90")).getOr(90) as the first line of reduced. Then remove it and give reduced a second parameter named percent instead.',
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
