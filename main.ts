// The Worst Sentence in a Code Review: holds one original sentence — the
// single most painful thing a person could hear in a code review — and
// writes it to $MAKEFUN_OUTPUT_DIR/entry.txt (default /output).
//
// The sentence is written as the reviewer's own line, in the voice of
// someone reading the diff across a desk: the PR description promises a
// "small refactor", the diff touches 47 files, and the reviewer stops the
// review before it starts to argue about the word "small" — the worst
// thing to hear, because it means the review has not even begun and the
// author already has to defend the size of the change. The humour comes
// from recognition — every reviewer has opened a "small" PR that was not
// small — not from a stock complaint: it names the concrete things a
// reviewer actually looks at (the PR description, the diff, the file
// count) and says it in one breath, the way a person would.
// The competition's gate requires entry.txt to be UTF-8 text of 1 to
// 280 characters, so the program checks that before writing.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const line =
  "Your PR description says 'small refactor' and the diff touches 47 files, so before we review anything, let's agree on what 'small' means.";

const MIN_CHARS = 1;
const MAX_CHARS = 280;

function abort(reason: string): never {
  console.error("entry rejected:", reason);
  process.exit(1);
}

function checkLine(text: string): { chars: number; bytes: number } {
  if (text.trim() === "") {
    abort("the line is blank");
  }
  if (text.includes("\n") || text.includes("\r")) {
    abort("the line must be a single line");
  }
  // A review sentence is plain text: no control characters may sneak in.
  for (const ch of text) {
    if (ch.charCodeAt(0) < 0x20) {
      abort(`the line contains a control character (U+${ch.charCodeAt(0).toString(16).padStart(4, "0")})`);
    }
  }
  const chars = Array.from(text).length;
  if (chars < MIN_CHARS || chars > MAX_CHARS) {
    abort(`the line is ${chars} characters; the gate allows ${MIN_CHARS}-${MAX_CHARS}`);
  }
  const bytes = Buffer.byteLength(text, "utf8");
  return { chars, bytes };
}

function main(): void {
  const { chars, bytes } = checkLine(line);

  const targetDir = process.env.MAKEFUN_OUTPUT_DIR?.trim() || "/output";
  if (!existsSync(targetDir)) {
    mkdirSync(targetDir, { recursive: true });
  }
  const targetPath = join(targetDir, "entry.txt");
  writeFileSync(targetPath, line, "utf8");

  const roundTrip = readFileSync(targetPath, "utf8");
  if (roundTrip !== line) {
    abort("entry.txt does not match the line byte for byte");
  }
  const roundTripBytes = Buffer.byteLength(roundTrip, "utf8");
  if (roundTripBytes !== bytes) {
    abort(`entry.txt is ${roundTripBytes} bytes; expected ${bytes}`);
  }

  console.log(`wrote ${targetPath}: ${chars} characters, ${bytes} bytes`);
}

main();
