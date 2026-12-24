import type { Link, Locator } from 'react-native-readium';

export interface Chapter {
  title: string;
  href: string;
  /** How many chapters or parts it lies within. */
  depth: number;
}

/** The part of the book that one of its files takes up, counted in positions. */
interface Span {
  start: number;
  length: number;
  type: string;
}

export const fileOf = (href: string) => href.replace(/^\//, '').split('#', 1)[0];

/** Turns places in the book into fractions of the whole book, from 0 to 1, and back. */
export class BookMap {
  private readonly files = new Map<string, Span>();
  private readonly total: number;
  readonly chapters: Chapter[];

  /** `positions` are Readium's: evenly sized steps through the book, in reading order. */
  constructor(positions: Locator[], tableOfContents: Link[]) {
    this.total = positions.length;
    positions.forEach(({ href, type }, index) => {
      const file = this.files.get(fileOf(href));
      if (file) file.length += 1;
      else this.files.set(fileOf(href), { start: index, length: 1, type });
    });
    this.chapters = listChapters(tableOfContents);
  }

  fractionOf({ href, locations }: Locator): number | undefined {
    const file = this.files.get(fileOf(href));
    if (!file) return undefined;
    return (file.start + (locations?.progression ?? 0) * file.length) / this.total;
  }

  /**
   * Readium goes to the nearest page, and past the last position of a file that can be one page
   * too many, after which it ignores a swipe. Only the very end of the book goes that far.
   */
  locatorAt(fraction: number): Locator | undefined {
    const position = fraction * this.total;
    let last: Locator | undefined;
    for (const [href, { start, length, type }] of this.files) {
      if (last && position < start) break;
      const furthest = fraction < 1 ? 1 - 1 / length : 1;
      const progression = Math.min((position - start) / length, furthest);
      last = { href, type, locations: { progression, totalProgression: fraction } };
    }
    return last;
  }

  locatorOf({ href, title }: Chapter): Locator {
    const type = this.files.get(fileOf(href))?.type ?? 'application/xhtml+xml';
    return { href: decodeAnchor(href), type, title, locations: { progression: 0 } };
  }

  /**
   * The index of the chapter that a place is in, or -1 before the first one. It isn't `exact`
   * when several chapters share the file, because Readium doesn't say where in the file they
   * begin. The index is then that of the first of them.
   */
  chapterAt({ href }: Locator): { index: number; exact: boolean } {
    const here = fileOf(href);
    const inFile = this.chapters.filter(chapter => fileOf(chapter.href) === here);
    if (inFile.length > 0) {
      const exact = inFile.every(chapter => chapter.href === inFile[0].href);
      return { index: this.chapters.indexOf(exact ? inFile[inFile.length - 1] : inFile[0]), exact };
    }

    // A chapter can go on over several files, of which only the first is in the contents.
    const place = this.files.get(here)?.start ?? -1;
    let index = -1;
    let latest = -1;
    this.chapters.forEach((chapter, i) => {
      const start = this.files.get(fileOf(chapter.href))?.start ?? -1;
      if (start >= latest && start >= 0 && start < place) {
        index = i;
        latest = start;
      }
    });
    return { index, exact: true };
  }
}

function listChapters(links: Link[], depth = 0): Chapter[] {
  return links.flatMap(link => {
    const children = link.children ?? [];
    const title = link.title?.replace(/\s+/g, ' ').trim();
    const href = targetOf(link);
    if (!title || !href) return listChapters(children, depth);
    return [{ title, href, depth }, ...listChapters(children, depth + 1)];
  });
}

/** A heading that only groups chapters has no place of its own, so it leads to the first one. */
function targetOf(link: Link): string | undefined {
  if (fileOf(link.href)) return link.href;
  for (const child of link.children ?? []) {
    const href = targetOf(child);
    if (href) return href;
  }
  return undefined;
}

/** Readium looks the anchor up as it is, so "#%C3%BCber" has to become "#über". */
function decodeAnchor(href: string): string {
  const at = href.indexOf('#');
  if (at < 0) return href;
  try {
    return href.slice(0, at) + decodeURIComponent(href.slice(at));
  } catch {
    return href;
  }
}
