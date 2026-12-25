export const THEMES = ['light', 'sepia', 'dark'] as const;
export const FONTS = ['book', 'serif', 'sans-serif'] as const;
export const FONT_SIZES = [0.85, 1, 1.15, 1.3, 1.5, 1.75] as const;

export interface Settings {
  theme: (typeof THEMES)[number];
  /** "book" keeps the font that the book asks for. */
  font: (typeof FONTS)[number];
  /** An index into FONT_SIZES. */
  fontStep: number;
  /** Scroll through a chapter instead of turning pages. */
  scroll: boolean;
  /** Keep the progress bar below the page, rather than only with the chapters. */
  showBar: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  font: 'book',
  fontStep: 1,
  scroll: false,
  showBar: true,
};

/** Reads stored settings, using the default for anything missing or no longer valid. */
export function parseSettings(stored: string | null): Settings {
  let value: Partial<Record<keyof Settings, unknown>> = {};
  try {
    value = JSON.parse(stored ?? '{}') ?? {};
  } catch {
    // Unreadable settings are not worth stopping the app for.
  }
  return {
    theme: THEMES.find(theme => theme === value.theme) ?? DEFAULT_SETTINGS.theme,
    font: FONTS.find(font => font === value.font) ?? DEFAULT_SETTINGS.font,
    fontStep:
      typeof value.fontStep === 'number' && value.fontStep in FONT_SIZES
        ? value.fontStep
        : DEFAULT_SETTINGS.fontStep,
    scroll: typeof value.scroll === 'boolean' ? value.scroll : DEFAULT_SETTINGS.scroll,
    showBar: typeof value.showBar === 'boolean' ? value.showBar : DEFAULT_SETTINGS.showBar,
  };
}
