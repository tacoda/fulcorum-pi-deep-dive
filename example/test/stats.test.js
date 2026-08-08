import { test } from "node:test";
import assert from "node:assert/strict";
import { wordCount, charCount } from "../src/stats.js";

test("wordCount counts whitespace-separated tokens", () => {
  assert.equal(wordCount("one two three"), 3);
  assert.equal(wordCount("  padded   words  "), 2);
});

test("wordCount is zero for empty or blank input", () => {
  assert.equal(wordCount(""), 0);
  assert.equal(wordCount("   "), 0);
});

test("charCount counts every character", () => {
  assert.equal(charCount("abc"), 3);
  assert.equal(charCount(""), 0);
});
