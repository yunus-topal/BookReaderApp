import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
// @ts-ignore: node runs the TypeScript file directly
import worker from '../src/index.ts';

let usage: Map<string, string>;
let pending: Promise<unknown>[];
let deepl: { url: string; init: any }[];
let answer: () => Response;
const realFetch = globalThis.fetch;

beforeEach(() => {
  usage = new Map();
  pending = [];
  deepl = [];
  answer = () => Response.json({ translations: [{ text: 'the train' }] });
  globalThis.fetch = (async (url: string, init: any) => {
    deepl.push({ url, init });
    return answer();
  }) as any;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const env = (overrides = {}) =>
  ({
    DEEPL_API_KEY: 'key:fx',
    ACCESS_CODES: 'yunus:first-code, friend:second-code',
    MONTHLY_CHARACTERS_PER_CODE: 100,
    USAGE: {
      get: async (key: string) => usage.get(key) ?? null,
      put: async (key: string, value: string) => void usage.set(key, value),
    },
    ...overrides,
  }) as any;

async function call(path: string, code: string | null, body?: unknown, overrides = {}) {
  const response = await worker.fetch(
    new Request(`https://server.test${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: code ? { Authorization: `Bearer ${code}` } : {},
      body: body === undefined ? undefined : JSON.stringify(body),
    }) as any,
    env(overrides),
    { waitUntil: (p: Promise<unknown>) => pending.push(p) } as any,
  );
  await Promise.all(pending);
  return { status: response.status, body: (await response.json()) as any };
}

test('rejects missing and unknown codes without calling DeepL', async () => {
  for (const code of [null, 'nope', 'yunus', 'yunus:first-code', 'first-code, friend']) {
    const result = await call('/translate', code, { text: 'Zug', source: 'de' });
    assert.deepEqual(result, { status: 401, body: { error: 'invalid_code' } });
  }
  assert.equal(deepl.length, 0);
});

test('checks a code', async () => {
  assert.equal((await call('/check', 'second-code')).status, 200);
  assert.equal((await call('/check', 'wrong')).status, 401);
});

test('translates German to English with the sentence as context', async () => {
  const result = await call('/translate', 'first-code', {
    text: ' der Zug ',
    source: 'de',
    context: 'Dann kam der Zug.',
  });
  assert.deepEqual(result, { status: 200, body: { translation: 'the train' } });
  assert.equal(deepl[0].url, 'https://api-free.deepl.com/v2/translate');
  assert.equal(deepl[0].init.headers.Authorization, 'DeepL-Auth-Key key:fx');
  assert.deepEqual(JSON.parse(deepl[0].init.body), {
    text: ['der Zug'],
    source_lang: 'DE',
    target_lang: 'EN-US',
    context: 'Dann kam der Zug.',
  });
});

test('translates English to German, and uses the paid host for a paid key', async () => {
  await call('/translate', 'first-code', { text: 'train', source: 'en' }, { DEEPL_API_KEY: 'paid' });
  assert.equal(deepl[0].url, 'https://api.deepl.com/v2/translate');
  assert.equal(JSON.parse(deepl[0].init.body).target_lang, 'DE');
});

test('limits each code on its own', async () => {
  const text = 'x'.repeat(60);
  assert.equal((await call('/translate', 'first-code', { text, source: 'de' })).status, 200);
  const second = await call('/translate', 'first-code', { text, source: 'de' });
  assert.deepEqual(second, { status: 429, body: { error: 'monthly_limit' } });
  assert.equal((await call('/translate', 'second-code', { text, source: 'de' })).status, 200);
});

test('refuses bad input', async () => {
  const bad = [{}, { text: 'Zug' }, { text: ' ', source: 'de' }, { text: 'Zug', source: 'toString' }];
  for (const body of bad) assert.equal((await call('/translate', 'first-code', body)).status, 400);
  const long = { text: 'x'.repeat(1501), source: 'de' };
  assert.equal((await call('/translate', 'first-code', long)).status, 413);
  assert.equal(deepl.length, 0);
});

test('reports DeepL problems and does not count them', async () => {
  for (const [status, expected] of [[456, 429], [429, 503], [403, 502]]) {
    answer = () => new Response('', { status });
    assert.equal((await call('/translate', 'first-code', { text: 'Zug', source: 'de' })).status, expected);
  }
  assert.equal(usage.size, 0);
});

test('says so when the secrets are missing', async () => {
  assert.equal((await call('/check', 'first-code', undefined, { ACCESS_CODES: '' })).status, 500);
});
