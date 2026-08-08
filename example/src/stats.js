// Pure logic. No I/O here — the CLI layer does that.
// Keeping I/O out of core is what makes these functions cheap to test,
// and it is the seam the workshop's first coding task extends.

export function wordCount(text) {
  const trimmed = text.trim();
  if (trimmed === "") return 0;
  return trimmed.split(/\s+/).length;
}

export function charCount(text) {
  return text.length;
}
