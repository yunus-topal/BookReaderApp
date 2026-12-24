import type { Locator } from 'react-native-readium';

/** The places that were left by jumping, to go back to one by one. */
export interface Trail {
  /** Last left last. */
  places: Locator[];
  /** When it last changed. */
  changedAt: number;
}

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
  return { places: [], changedAt: 0 };
}
