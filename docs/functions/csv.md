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
