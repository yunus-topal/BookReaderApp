import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-ignore: node runs the TypeScript file directly
import { DEFAULT_SETTINGS, parseSettings } from '../src/settings.ts';

test('reads what was stored', () => {
  const settings = {
    theme: 'dark',
    font: 'serif',
    fontStep: 3,
    scroll: true,
    showBar: false,
  } as const;
  assert.deepEqual(parseSettings(JSON.stringify(settings)), settings);
});

test('falls back to the defaults for anything missing or broken', () => {
  for (const stored of [null, '', '{', 'null', '[]', '{"theme":"pink","fontStep":99,"scroll":1}']) {
    assert.deepEqual(parseSettings(stored), DEFAULT_SETTINGS);
  }
  assert.deepEqual(parseSettings('{"theme":"sepia"}'), { ...DEFAULT_SETTINGS, theme: 'sepia' });
});
