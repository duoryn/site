---
title: CSV tables
group: Data formats
summary: Read and write tables as text, such as the exports of a spreadsheet.
module: csv
---

A CSV file is a table as plain text: one line for each row, with a comma between the fields. The module `csv` also handles the hard cases, such as a comma or a line break inside of a field.

| You want | Use |
| --- | --- |
| Read a table whose first line has the names of the columns | `csvMaps(text, ",")?` |
| Read any table, row by row | `csvRows(text, ",")?` |
| Write a table | `csvText(rows, ",")` |

The second argument is the separator. Most files use `","`. Spreadsheets in many countries write `";"`, and for tabs it is `"\t"`.

## Read a table

### csvMaps
Read a table by the names of its columns.
Words: csv header, column name, dictreader, parse csv, import spreadsheet, excel, table to map

Each row becomes a map from the name of the column to the value. Every value is a Text, so use `parseInt`, `parseFloat` or `decimal` for numbers.

```duoryn
use csv

fn main() {
    let text = "name,price\nTea,3\nCake,5\n"
    let rows = csvMaps(text, ",")?
    for row in rows { print(row["name"] + " costs " + row["price"]) }
    print(rows.sum(row => parseInt(row["price"])?))
}
```

```output
Tea costs 3
Cake costs 5
8
```

A row with too many or too few fields is an error that names the line.

```duoryn stops
use csv

fn main() {
    let rows = csvMaps("name,price\nTea,3\nCake\n", ",")?
    print(rows.len)
}
```

```output
main.duo:4: line 3: expected 2 fields, found 1
```

To read from a file, take its text with `readText` first.

```duoryn
use csv

fn main() uses files, console {
    writeFile("team.csv", "name;city\nAda;Rome\nBo;Oslo\n")?
    let rows = csvMaps(readText("team.csv")?, ";")?
    print(rows.map(row => row["name"] + " in " + row["city"]).join(", "))
}
```

```output
Ada in Rome, Bo in Oslo
```

```edges
> csvMaps("name,price\nTea,3\n", ",")
= Ok([{"name":"Tea","price":"3"}])
> csvMaps("", ",")
= Ok([])
> csvMaps("name,price\n", ",")
# Only names and no rows give an empty list.
= Ok([])
> csvMaps("name,price\nTea\n", ",")
= Err("line 2: expected 2 fields, found 1")
> csvMaps("name,price\nTea,3,4\n", ",")
= Err("line 2: expected 2 fields, found 3")
> csvMaps("name,name\nTea,3\n", ",")
= Err("line 1: two columns with the name \"name\"")
> csvMaps("name,price\nTea,\n", ",")
# An empty field is an empty text.
= Ok([{"name":"Tea","price":""}])
> csvMaps("name,price\n\nTea,3\n\n", ",")
# Empty lines are left out.
= Ok([{"name":"Tea","price":"3"}])
> csvMaps("name, price\nTea, 3\n", ",")
# The blanks belong to the name and to the value.
= Ok([{"name":"Tea"," price":" 3"}])
> csvMaps("name;price\nTea;3\n", ",")
# With the wrong separator there is only one column.
= Ok([{"name;price":"Tea;3"}])
> csvMaps("name,price\nTea,3\n", ",")?[0]["Price"]
! the map has no key "Price"
> csvMaps("name\nTea\n", "")
= Err("a CSV separator is one ASCII character other than a quote or a line end")
> csvMaps("\ufeffname\nTea\n", ",")
# The mark that spreadsheets put in front of a file is left out.
= Ok([{"name":"Tea"}])
```

### csvRows
Read a table as a list of rows, each with a list of fields.
Words: split csv line, parse csv, comma separated, without header, tsv, tab separated, columns by number

Use this for a table without names in the first line. Do not split the lines yourself: the comma in `"Tea, green"` belongs to the field.

```duoryn
use csv

fn main() {
    let rows = csvRows("\"Tea, green\",3\nCake,5\n", ",")?
    print(rows.len)
    print(rows[0][0])
    print(rows[1][1])
}
```

```output
2
Tea, green
5
```

Here the rows may have different lengths. Look at `row.len` before you read a field such as `row[4]`.

```edges
> csvRows("a,b\nc\n", ",")
= Ok([["a","b"],["c"]])
> csvRows("", ",")
= Ok([])
> csvRows("a", ",")
= Ok([["a"]])
> csvRows("a,,", ",")
= Ok([["a","",""]])
> csvRows("\n\na\n", ",")
= Ok([["a"]])
> csvRows("\"a,b\",c", ",")
= Ok([["a,b","c"]])
> csvRows("\"say \"\"hi\"\"\"", ",")
# Two quotes inside of a field stand for one.
= Ok([["say \"hi\""]])
> csvRows("\"a\nb\",c", ",")
= Ok([["a\nb","c"]])
> csvRows("a\r\nb\rc", ",")
= Ok([["a"],["b"],["c"]])
> csvRows(" \"a\"", ",")
# A field in quotes starts right behind the separator.
= Err("line 1: a quote inside of a field without quotes")
> csvRows("\"a", ",")
= Err("line 1: a quote is never closed")
> csvRows("\"a\"b", ",")
= Err("line 1: text behind a closing quote")
> csvRows("a\tb", "\t")
= Ok([["a","b"]])
> csvRows("a;b", ";;")
= Err("a CSV separator is one ASCII character other than a quote or a line end")
> csvRows("aäb", "ä")
= Err("a CSV separator is one ASCII character other than a quote or a line end")
```

## Write a table

### csvText
Write a whole table as CSV text.
Words: export csv, write csv, to csv, spreadsheet, excel, save table

Every field is a Text, so turn numbers into texts first. Quotes are added where a field needs them.

```duoryn
use csv

record Product { name: Text, price: Int }

fn main() {
    let products = [Product { name: "Tea, green", price: 3 }, Product { name: "Cake", price: 5 }]
    let rows = products.map(p => [p.name, intText(p.price)])
    let table = csvText([["name", "price"]] + rows, ",")
    for line in table.lines() { print(line) }
}
```

```output
name,price
"Tea, green",3
Cake,5
```

To make a file of it, use `writeFile("prices.csv", table)?`. Every line ends with the two characters `\r\n`, as the standard for CSV wants it.

Two things to know when people open the file in a spreadsheet program. Put `"\ufeff"` in front of the whole text when letters such as é look wrong there. And a field that starts with `=`, `+`, `-` or `@` runs as a formula, so put a `'` in front of it when the text comes from strangers.

```edges
> csvText([["a", "b"], ["c", "d"]], ",")
= "a,b\r\nc,d\r\n"
> csvText([], ",")
= ""
> csvText([["a,b", "c"]], ",")
= "\"a,b\",c\r\n"
> csvText([["a;b", "c"]], ",")
# Only the separator itself needs quotes.
= "a;b,c\r\n"
> csvText([["say \"hi\""]], ",")
= "\"say \"\"hi\"\"\"\r\n"
> csvText([["a\nb"]], ",")
= "\"a\nb\"\r\n"
> csvText([["a", ""]], ",")
= "a,\r\n"
> csvText([[""]], ",")
# Without the quotes, the line would be empty and get lost when somebody reads it.
= "\"\"\r\n"
> csvText([["a"], ["b", "c"]], ",")
# The length of the rows is not checked.
= "a\r\nb,c\r\n"
> csvRows(csvText([["a,b", "\"", "\n"]], ","), ",") == Ok([["a,b", "\"", "\n"]])
= true
> csvText([["=1+1"]], ",")
# A spreadsheet would calculate this.
= "=1+1\r\n"
> csvText([["a"]], ";;")
# A wrong separator stops the program here, while reading gives an error.
! assertion failed: a CSV separator is one ASCII character other than a quote or a line end
> csvText([["a", 5]], ",")
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
> csvText(["a", "b"], ",")
# It wants a list of rows, for one row use `csvLine`.
x E206  wrong arguments to csvText: got (List<Text>, Text), it is declared as fn csvText(rows: List<List<Text>>, separator: Text) -> Text
```

### csvLine
Write one row as a line of CSV.
Words: write row, append line, join with comma, escape csv field, log to csv

This is useful when a table grows line by line.

```duoryn
use csv

fn main() uses files, console {
    appendFile("visits.csv", csvLine(["Ada", "9:30"], ","))?
    appendFile("visits.csv", csvLine(["Bo \"the cook\"", "10:15"], ","))?
    for line in readText("visits.csv")?.lines() { print(line) }
}
```

```output
Ada,9:30
"Bo ""the cook""",10:15
```

```edges
> csvLine(["a", "b"], ",")
= "a,b\r\n"
> csvLine(["a"], ",")
= "a\r\n"
> csvLine([], ",")
= "\r\n"
> csvLine([""], ",")
= "\"\"\r\n"
> csvLine(["", ""], ",")
= ",\r\n"
> csvLine(["a,b", "a b"], ",")
= "\"a,b\",a b\r\n"
> csvLine(["1,5"], ";")
= "1,5\r\n"
> csvLine([" a "], ",")
= " a \r\n"
> csvLine(["a"], "")
! assertion failed: a CSV separator is one ASCII character other than a quote or a line end
> csvLine("a", ",")
x E206  wrong arguments to csvLine: got (Text, Text), it is declared as fn csvLine(fields: List<Text>, separator: Text) -> Text
```
