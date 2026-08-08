#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { wordCount, charCount } from "./stats.js";

function usage() {
  return "usage: stats <file> [--words] [--chars]";
}

export function run(argv) {
  const args = argv.slice(2);
  const flags = new Set(args.filter((a) => a.startsWith("--")));
  const files = args.filter((a) => !a.startsWith("--"));

  if (files.length !== 1) return { code: 2, out: usage() };

  let text;
  try {
    text = readFileSync(files[0], "utf8");
  } catch {
    return { code: 1, out: `cannot read file: ${files[0]}` };
  }

  const wantWords = flags.has("--words") || flags.size === 0;
  const wantChars = flags.has("--chars") || flags.size === 0;

  const lines = [];
  if (wantWords) lines.push(`words: ${wordCount(text)}`);
  if (wantChars) lines.push(`chars: ${charCount(text)}`);
  return { code: 0, out: lines.join("\n") };
}

const result = run(process.argv);
process.stdout.write(`${result.out}\n`);
process.exit(result.code);
