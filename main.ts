import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The one entry, held as named parts and composed into a single constant.
const SAW_THE_WAVE = "I saw you waving at your stop";
const FOUR_YEAR_OLDS = "the four-year-olds";
const THE_SONG = "The Wheels on the Bus";
const REFUSAL = "I do not stop mid-swish.";

const ENTRY =
  `${SAW_THE_WAVE}, but ${FOUR_YEAR_OLDS} were on the wipers verse of ${THE_SONG} and ${REFUSAL}`;

const BANNED = [
  "traffic",
  "running late",
  "sorry",
  "my bad",
  "mirror",
  "timetable",
  "pigeon",
  "soup",
  "umbrella",
  "coffee",
];

function fail(message: string): never {
  throw new Error(message);
}

function guard(name: string, ok: boolean, detail: string): void {
  if (!ok) throw new Error(`GUARD[${name}] failed: ${detail}`);
}

/**
 * Why the turn has to land on the last words: the judge reads one line and
 * scores the joke's turn arriving before the sentence ends (criterion 3).
 * Ending on "mid-swish." makes the refusal itself the punchline; anything
 * after it would only trail off into explanation.
 *
 * Assertion -> judge criterion it protects:
 * - one-line (no CR/LF): 5, exactly one sentence and never two
 * - not-blank: the gate (UTF-8 text, not only white space)
 * - printable-ascii: the gate (bytes equal characters, clean UTF-8)
 * - length-1-200: the gate (1..280 chars) with a safety margin
 * - terminal-period / single-period / no-internal-period-space /
 *   no-internal-bang-question: 5, one clean sentence with no stitched-on second
 * - saw-you-waving: 1, the bus itself speaking to a rider it saw waving at the stop
 * - names-song / names-wipers-verse: 4, one small concrete everyday detail
 * - ends-mid-swish: 3, the turn lands on the final words before the sentence ends
 * - no-banned-word: 4, blocks generic traffic / running-late excuses
 */
function validate(text: string): void {
  guard("one-line", !/[\r\n]/.test(text), "entry must be exactly one line with no CR or LF");
  guard("not-blank", text.trim().length > 0, "entry must not be blank or only white space");
  for (const ch of text) {
    const code = ch.codePointAt(0)!;
    guard(
      "printable-ascii",
      code >= 0x20 && code <= 0x7e,
      `entry must be printable ASCII 0x20-0x7E, got U+${code.toString(16)}`,
    );
  }
  const chars = [...text].length;
  guard("length-1-200", chars >= 1 && chars <= 200, `entry must be 1 to 200 characters, got ${chars}`);
  guard("terminal-period", text.endsWith("."), "entry must end with a period");
  guard(
    "single-period",
    text.split(".").length - 1 === 1,
    "entry must have exactly one terminator period",
  );
  guard(
    "no-internal-period-space",
    !text.slice(0, -1).includes(". "),
    'entry must have no internal ". "',
  );
  guard(
    "no-internal-bang-question",
    !text.includes("! ") && !text.includes("? "),
    'entry must have no internal "! " or "? "',
  );
  guard(
    "saw-you-waving",
    text.startsWith("I saw you waving"),
    'entry must open by acknowledging the rider ("I saw you waving")',
  );
  guard(
    "names-song",
    text.includes("The Wheels on the Bus"),
    'entry must name the song "The Wheels on the Bus"',
  );
  guard("names-wipers-verse", text.includes("wipers"), 'entry must name the wipers verse ("wipers")');
  guard("ends-mid-swish", text.endsWith("mid-swish."), 'entry must end with "mid-swish."');
  const lower = text.toLowerCase();
  for (const word of BANNED) {
    guard("no-banned-word", !lower.includes(word), `entry must not contain "${word}"`);
  }
}

function main(): void {
  validate(ENTRY);

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });

  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, ENTRY, "utf8");

  const expected = Buffer.from(ENTRY, "utf8");
  const onDisk = readFileSync(outPath);
  guard(
    "readback-bytes",
    onDisk.equals(expected),
    "bytes read back from disk do not equal expected bytes",
  );

  console.log(`chars: ${[...ENTRY].length}`);
  console.log(`bytes: ${expected.length}`);
  console.log(ENTRY);
}

main();
