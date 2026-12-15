// Fastest Nested JSON Flattener to Dotted CSV.
//
// Reads the single /input/<id>.in file (a JSON array of row objects),
// flattens nested plain objects into dot-joined column names, and writes
// /output/<id>.out as CSV: header of every column name sorted by UTF-16
// code units (JavaScript's default sort), one LF-ended line per row.
//
// Cell forms: strings as their decoded text, numbers and booleans as
// JSON.stringify writes them, arrays as compact JSON.stringify text,
// null and missing fields as empty cells (null still names its column),
// and an empty object names no column. A field is quoted exactly when it
// contains a comma, a double quote, an LF or a CR; inner quotes double.
//
// Speed notes: one JSON.parse, one recursive walk per row. Column names
// get a numeric index on first sight (kept in a null-prototype map, so
// keys like __proto__ and constructor are plain data) and each row's
// cells live in a plain array at those indexes, so emitting a wide,
// sparse table is array indexing rather than a hash lookup per cell.
// Cells are CSV-escaped once while flattening, and the whole output is
// built with a single join.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// The input directory holds exactly one file, <id>.in.
let inputName = "";
for (const name of readdirSync(inputDir)) {
  if (name.endsWith(".in")) {
    inputName = name;
    break;
  }
}
const rows = JSON.parse(readFileSync(inputDir + "/" + inputName, "utf8"));

const NEEDS_QUOTES = /[",\n\r]/;

// Quote a field only when the rules require it, doubling inner quotes.
function escapeField(text) {
  if (!NEEDS_QUOTES.test(text)) return text;
  return '"' + text.replaceAll('"', '""') + '"';
}

// Every column name seen anywhere, in first-seen order, plus a
// null-prototype map from name to its index. The null prototype keeps
// names like __proto__ and constructor ordinary data.
const columnNames = [];
const columnIndex = Object.create(null);
const flatRows = new Array(rows.length);

// Walk one row object, recording each leaf cell at its column index.
// Nested plain objects recurse; every other value is a single cell.
function flattenInto(obj, prefix, cells) {
  const keys = Object.keys(obj);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const value = obj[key];
    const name = prefix + key;
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      flattenInto(value, name + ".", cells);
      continue;
    }
    let index = columnIndex[name];
    if (index === undefined) {
      index = columnNames.length;
      columnIndex[name] = index;
      columnNames.push(name);
    }
    if (value === null) {
      cells[index] = "";
    } else if (typeof value === "string") {
      cells[index] = escapeField(value);
    } else if (typeof value === "number" || typeof value === "boolean") {
      // String() matches JSON.stringify for every finite number and for
      // true/false; input numbers are already in JSON.stringify form.
      cells[index] = String(value);
    } else {
      // An array cell is its compact JSON text, kept whole.
      cells[index] = escapeField(JSON.stringify(value));
    }
  }
}

for (let r = 0; r < rows.length; r++) {
  const cells = [];
  flattenInto(rows[r], "", cells);
  flatRows[r] = cells;
}

// Default sort is UTF-16 code-unit order over the whole dotted name,
// which is exactly the order the brief specifies. Sorting a copy keeps
// first-seen indexes valid; emitOrder then maps each output position
// back to the index rows stored their cells at.
const sortedNames = columnNames.slice().sort();
const emitOrder = new Array(sortedNames.length);
for (let c = 0; c < sortedNames.length; c++) {
  emitOrder[c] = columnIndex[sortedNames[c]];
}

const lines = new Array(rows.length + 1);
const header = new Array(sortedNames.length);
for (let c = 0; c < sortedNames.length; c++) {
  header[c] = escapeField(sortedNames[c]);
}
lines[0] = header.join(",");

for (let r = 0; r < rows.length; r++) {
  const cells = flatRows[r];
  const parts = new Array(emitOrder.length);
  for (let c = 0; c < emitOrder.length; c++) {
    const cell = cells[emitOrder[c]];
    parts[c] = cell === undefined ? "" : cell;
  }
  lines[r + 1] = parts.join(",");
}

// Every line ends with one LF, the header always present: an empty input
// array yields lines = [""] and therefore a single LF.
const outputName = inputName.slice(0, -3) + ".out";
writeFileSync(outputDir + "/" + outputName, lines.join("\n") + "\n");
