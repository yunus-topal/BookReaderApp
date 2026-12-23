import type { Settings } from './settings';

export interface Colors {
  background: string;
  /** Panels that lie on top of the page. */
  card: string;
  text: string;
  subtle: string;
  border: string;
  accent: string;
  onAccent: string;
  error: string;
}

export const COLORS: Record<Settings['theme'], Colors> = {
  light: {
    background: '#ffffff',
    card: '#ffffff',
    text: '#1c1b1f',
    subtle: '#6b6775',
    border: '#e3e0ea',
    accent: '#4338ca',
    onAccent: '#ffffff',
    error: '#b3261e',
  },
  sepia: {
    background: '#f4ecd8',
    card: '#fbf5e6',
    text: '#43352a',
    subtle: '#75614e',
    border: '#dccfb4',
    accent: '#8a4b1f',
    onAccent: '#ffffff',
    error: '#a3271c',
  },
  dark: {
    background: '#121212',
    card: '#1f1e22',
    text: '#e6e1e5',
    subtle: '#a39fa9',
    border: '#38353e',
    accent: '#b4b0ff',
    onAccent: '#1c1b4b',
    error: '#ffb4ab',
  },
};
