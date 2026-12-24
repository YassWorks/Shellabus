/** The form in which two typed answers are compared. Typos are never forgiven. */
export function normalizeAnswer(value: string, caseSensitive = false): string {
  const plain = value
    .normalize("NFC")
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
    .replace(/\s+/gu, " ")
    .trim();
  return caseSensitive ? plain : plain.toLowerCase();
}

export function matchesAny(value: string, accepted: string[], caseSensitive = false): boolean {
  const given = normalizeAnswer(value, caseSensitive);
  return accepted.some((answer) => normalizeAnswer(answer, caseSensitive) === given);
}
