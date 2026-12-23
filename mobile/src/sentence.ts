// The reader gives up to about 200 characters on each side of a selection. A side this long
// without a sentence boundary was most likely cut off rather than being the edge of the chapter.
const CUT_OFF_LENGTH = 150;

// Closing marks, then either a space or, where two paragraphs run together, a capital letter.
// What follows a space must not be lower case, so »Warum?« fragte sie stays one sentence.
const BOUNDARY = /[.!?…]+["'“”’«»)\]]*?(?:\s+(?![a-zäöüß\s])|(?=[„»]?[A-ZÄÖÜ])|$)/g;

const ABBREVIATION =
  /(?:^|[\s(„»“"])(?:[A-Za-z]|\d{1,2}|Dr|Prof|Nr|St|Hr|Fr|bzw|ca|vgl|usw|Mr|Mrs|Ms)\.\s*$/;

/** The sentence, or run of sentences, that contains the selection. */
export function sentenceAround(before: string, selection: string, after: string): string {
  const full = before + selection + after;
  const from = before.length + (selection.length - selection.trimStart().length);
  const to = from + selection.trim().length;

  let start: number | null = null;
  let end: number | null = null;
  for (const match of full.matchAll(BOUNDARY)) {
    const boundary = match.index + match[0].length;
    if (ABBREVIATION.test(full.slice(0, boundary)) && boundary < full.length) continue;
    if (boundary <= from) {
      start = boundary;
    } else if (boundary >= to) {
      end = boundary;
      break;
    }
  }

  const sentence = full.slice(start ?? 0, end ?? full.length).replace(/\s+/g, ' ').trim();
  const cutBefore = start === null && before.length >= CUT_OFF_LENGTH;
  const cutAfter = end === null && after.length >= CUT_OFF_LENGTH;
  return `${cutBefore ? '… ' : ''}${sentence}${cutAfter ? ' …' : ''}`;
}
