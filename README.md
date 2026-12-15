# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/toirant/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce-repo/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/toirant/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce-repo/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/leaderboard)

Entry for the make.fun bounty
[Fastest Nested JSON Flattener to Dotted CSV](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce):
flatten a JSON array of objects into one CSV table, least CPU time wins.

## How it works

`main.ts` (plain JavaScript, Node 22 standard library only) reads the single
`/input/<id>.in` file and writes `/output/<id>.out`:

- One `JSON.parse`, then one recursive walk per row. Nested plain objects
  flatten into dot-joined column names (`user.name`, `a.b.c`); every other
  value is one cell.
- Column names get a numeric index on first sight, kept in a
  null-prototype map so keys like `__proto__` and `constructor` are plain
  data. Each row's cells live in an array at those indexes, so emitting a
  wide, sparse table is array indexing rather than a hash lookup per cell.
- Cells are CSV-escaped once, while flattening: strings as their decoded
  text, numbers and booleans as `JSON.stringify` writes them, arrays as
  compact `JSON.stringify` text, `null` and missing fields as empty cells
  (`null` still names its column), and an empty object names no column.
- The header is every column name sorted by UTF-16 code units
  (JavaScript's default sort), always written — an empty input array
  produces a single LF. Fields are quoted exactly when they contain a
  comma, a double quote, an LF or a CR, with inner quotes doubled; every
  line ends with one LF.

## Run

```sh
node main.ts   # reads /input/<id>.in, writes /output/<id>.out
```

`MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR` override the directories when set.

## License

MIT — see [LICENSE](LICENSE).
