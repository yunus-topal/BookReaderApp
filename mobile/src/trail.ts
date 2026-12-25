import type { Locator } from 'react-native-readium';

/** The places that were left by jumping, to go back to one by one. */
export interface Trail {
  /** Last left last. */
  places: Locator[];
  /** When it last changed. */
  changedAt: number;
}

export const NO_TRAIL: Trail = { places: [], changedAt: 0 };

/** By then the reader has settled at the new place, and an offer to go back is only clutter. */
const EXPIRY = 24 * 60 * 60 * 1000;
const LONGEST = 50;

/** Remembers the place that a jump leaves. */
export function leave({ places }: Trail, place: Locator, now: number): Trail {
  return { places: [...places, place].slice(-LONGEST), changedAt: now };
}

/** Takes off the place that the reader goes back to. */
export function goBack({ places }: Trail, now: number): Trail {
  return { places: places.slice(0, -1), changedAt: now };
}

export function parseTrail(stored: string | null, now: number): Trail {
  try {
    const trail = JSON.parse(stored ?? 'null');
    if (Array.isArray(trail?.places) && now - trail.changedAt < EXPIRY) return trail;
  } catch {
    // A trail that can't be read is not worth stopping the reader for.
  }
  return NO_TRAIL;
}

/** After this many pages turned one by one, the reader has settled and the trail is dropped. */
export const TURNS_TO_SETTLE = 3;

/** How long a jump may take to arrive. */
const LANDING = 3000;
/** Readium reports the same page with tiny differences. */
const SAME_PAGE = 0.001;

/** Counts pages turned since the last jump, telling them apart from the jump itself. */
export class TurnCounter {
  private turns = 0;
  private page: { file: string; progression: number } | null = null;
  private landing: { file: string; until: number } | null = null;

  jump(file: string, now: number) {
    this.turns = 0;
    this.page = null;
    this.landing = { file, until: now + LANDING };
  }

  /** Takes each place that Readium reports, and gives the number of turns so far. */
  see(file: string, progression: number, now: number): number {
    if (this.landing) {
      // On the way to another file, the old one can still be reported.
      if (file !== this.landing.file && now < this.landing.until) return this.turns;
      this.landing = null;
    }
    const { page } = this;
    if (page?.file === file && Math.abs(page.progression - progression) < SAME_PAGE) {
      return this.turns;
    }
    this.page = { file, progression };
    if (page) this.turns += 1;
    return this.turns;
  }
}
