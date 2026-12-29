/**
 * Fills the tables and pictures behind `<languages>` and `<proglang>`:
 * generated/languages.ts and generated/proglangs.ts, every country's flag in
 * public/flags, and programming language logos in public/proglang.
 * Run by hand to update them, with unpacked copies of the npm packages
 * country-flag-icons and devicon:
 *
 *   node scripts/import-languages.mjs <country-flag-icons> <devicon>
 */
import {
  copyFile,
  mkdir,
  readFile,
  readdir,
  writeFile,
} from "node:fs/promises";
import path from "node:path";

const [flagPackage, devicon] = process.argv.slice(2);
if (!flagPackage || !devicon)
  throw new Error("Usage: import-languages.mjs <country-flag-icons> <devicon>");
const root = process.cwd();
const flagsTo = path.join(root, "public", "flags");
const logosTo = path.join(root, "public", "proglang");
await Promise.all(
  [flagsTo, logosTo].map((to) => mkdir(to, { recursive: true })),
);

// Flags.
const flagsFrom = path.join(flagPackage, "3x2");
const flags = (await readdir(flagsFrom)).filter((file) =>
  file.endsWith(".svg"),
);
await Promise.all(
  flags.map((file) =>
    copyFile(path.join(flagsFrom, file), path.join(flagsTo, file)),
  ),
);
await copyFile(
  path.join(flagPackage, "LICENSE"),
  path.join(flagsTo, "LICENSE"),
);

// Languages: every two-letter ISO 639-1 code, and some without one. Each gets
// the country where it's most used, by Unicode's likely subtags.
const english = new Intl.DisplayNames("en", { type: "language" });
const thai = new Intl.DisplayNames("th", { type: "language" });
const letters = "abcdefghijklmnopqrstuvwxyz";
const codes = [...letters].flatMap((a) => [...letters].map((b) => a + b));
const more = ["fil", "yue", "haw", "ceb", "sco", "hmn", "chr"];
const languages = new Map([
  ["Isan", ["tts", "Isan", "อีสาน", "TH"]],
  ["Northern Thai", ["nod", "Northern Thai", "ไทยถิ่นเหนือ", "TH"]],
]);
for (const code of [...codes, ...more]) {
  const locale = new Intl.Locale(code);
  const name = english.of(code);
  // Not a language, or an old code for another one.
  if (name === code || locale.language !== code || languages.has(name))
    continue;
  const { region } = locale.maximize();
  const flag = flags.includes(`${region}.svg`) ? region : "";
  languages.set(name, [code, name, thai.of(code), flag]);
}

// Programming languages: name, devicon folder, other names.
const PROGRAMMING = [
  ["APL", "apl"],
  ["AWK", "awk"],
  ["Ballerina", "ballerina"],
  ["Bash", "bash", "shell", "sh"],
  ["C", "c"],
  ["C#", "csharp", "csharp"],
  ["C++", "cplusplus", "cpp"],
  ["Cairo", "cairo"],
  ["Carbon", "carbon"],
  ["Ceylon", "ceylon"],
  ["Clojure", "clojure"],
  ["ClojureScript", "clojurescript"],
  ["COBOL", "cobol"],
  ["CoffeeScript", "coffeescript"],
  ["Crystal", "crystal"],
  ["CSS", "css3"],
  ["Dart", "dart"],
  ["Delphi", "delphi"],
  ["Elixir", "elixir"],
  ["Elm", "elm"],
  ["Erlang", "erlang"],
  ["F#", "fsharp", "fsharp"],
  ["Fish", "fish"],
  ["Fortran", "fortran"],
  ["Gleam", "gleam"],
  ["Go", "go", "golang"],
  ["GraphQL", "graphql"],
  ["Groovy", "groovy"],
  ["Haskell", "haskell"],
  ["Haxe", "haxe"],
  ["HTML", "html5", "html5"],
  ["Idris", "idris"],
  ["Java", "java"],
  ["JavaScript", "javascript", "js"],
  ["Jule", "jule"],
  ["Julia", "julia"],
  ["Kotlin", "kotlin"],
  ["LaTeX", "latex"],
  ["Lua", "lua"],
  ["Luau", "luau"],
  ["Markdown", "markdown", "md"],
  ["MATLAB", "matlab"],
  ["NASM", "nasm"],
  ["Nim", "nim"],
  ["Nix", "nixos"],
  ["Objective-C", "objectivec", "objc"],
  ["OCaml", "ocaml"],
  ["Odin", "odin"],
  ["Perl", "perl"],
  ["PHP", "php"],
  ["PowerShell", "powershell"],
  ["Processing", "processing"],
  ["Prolog", "prolog"],
  ["PureScript", "purescript"],
  ["Python", "python", "py"],
  ["R", "r"],
  ["Racket", "racket"],
  ["REXX", "rexx"],
  ["Ruby", "ruby", "rb"],
  ["Rust", "rust", "rs"],
  ["Sass", "sass", "scss"],
  ["Scala", "scala"],
  ["Solidity", "solidity"],
  ["Swift", "swift"],
  ["SystemVerilog", "systemverilog"],
  ["TypeScript", "typescript", "ts"],
  ["V", "vlang", "vlang"],
  ["Vala", "vala"],
  ["Verilog", "verilog"],
  ["Visual Basic", "visualbasic", "vb"],
  ["Vyper", "vyper"],
  ["WebAssembly", "wasm", "wasm"],
  ["Wolfram", "wolfram"],
  ["Zig", "zig"],
  ["Zsh", "zsh"],
];
/** Too dark for the dark page: their one-color version, redrawn in white. */
const DARK = new Set([
  "awk",
  "bash",
  "carbon",
  "cobol",
  "coffeescript",
  "crystal",
  "latex",
  "markdown",
  "purescript",
  "rust",
  "solidity",
  "zsh",
]);
const programming = [];
for (const [name, folder, ...aliases] of PROGRAMMING) {
  const from = path.join(devicon, "icons", folder);
  const files = await readdir(from);
  const kinds = ["original", "plain", "line"];
  if (DARK.has(folder)) kinds.unshift("plain");
  const file = kinds
    .map((kind) => `${folder}-${kind}.svg`)
    .find((candidate) => files.includes(candidate));
  if (!file) throw new Error(`No logo for ${name}: ${files.join(", ")}`);
  let svg = await readFile(path.join(from, file), "utf8");
  if (DARK.has(folder))
    svg = svg.replace("<svg", '<svg style="filter:brightness(0) invert(1)"');
  await writeFile(path.join(logosTo, `${folder}.svg`), svg);
  programming.push([name, folder, ...aliases]);
}
await copyFile(path.join(devicon, "LICENSE"), path.join(logosTo, "LICENSE"));

const write = (file, comment, type, name, rows) =>
  writeFile(
    path.join(root, "generated", file),
    `// Generated by scripts/import-languages.mjs.\n\n/** ${comment} */\nexport const ${name}: ${type}[] = [\n${rows.map((row) => `  ${JSON.stringify(row)},\n`).join("")}];\n`,
  );
await write(
  "languages.ts",
  "[code, English name, Thai name, country whose flag it gets (or empty)]",
  "[string, string, string, string]",
  "ALL_LANGUAGES",
  [...languages.values()].sort((a, b) => (a[1] < b[1] ? -1 : 1)),
);
await write(
  "proglangs.ts",
  "[name, its logo in public/proglang, …other names]",
  "[string, string, ...string[]]",
  "ALL_PROGRAMMING_LANGUAGES",
  programming,
);
console.log(
  `${languages.size} languages, ${flags.length} flags, ${programming.length} logos`,
);
