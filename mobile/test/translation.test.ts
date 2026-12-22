import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
// @ts-ignore: node runs the TypeScript file directly
import { bookLanguage, checkCode, translate } from '../src/translation.ts';

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const calls: { url: string; init: any }[] = [];
function serverAnswers(make: () => Response) {
  calls.length = 0;
  globalThis.fetch = (async (url: string, init: any) => {
    calls.push({ url, init });
    return make();
  }) as any;
}
const signal = () => new AbortController().signal;

test('books are German unless they say English', () => {
  assert.equal(bookLanguage(['en-GB']), 'en');
  assert.equal(bookLanguage(['de']), 'de');
  assert.equal(bookLanguage(undefined), 'de');
});

test('sends the code as a header and asks only once for the same text', async () => {
  serverAnswers(() => Response.json({ translation: 'train' }));
  const request = { text: 'Zug', source: 'de' as const, context: 'Der Zug kam.' };
  assert.equal(await translate(request, 'my-code', signal()), 'train');
  assert.equal(await translate(request, 'my-code', signal()), 'train');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.headers.Authorization, 'Bearer my-code');
  assert.deepEqual(JSON.parse(calls[0].init.body), request);
});

test('explains what went wrong', async () => {
  const request = { text: 'Haus', source: 'de' as const };
  const reasonOf = (run: Promise<unknown>) => run.then(() => null, e => e.reason);

  serverAnswers(() => Response.json({ error: 'invalid_code' }, { status: 401 }));
  assert.equal(await reasonOf(checkCode('bad')), 'invalid_code');
  serverAnswers(() => Response.json({ error: 'busy' }, { status: 503 }));
  assert.equal(await reasonOf(translate(request, 'c', signal())), 'unavailable');
  serverAnswers(() => new Response('<html>', { status: 404 }));
  assert.equal(await reasonOf(checkCode('c')), 'unavailable');
  serverAnswers(() => {
    throw new TypeError('Network request failed');
  });
  assert.equal(await reasonOf(translate(request, 'c', signal())), 'offline');
  assert.equal(
    await reasonOf(translate({ ...request, text: 'x'.repeat(1501) }, 'c', signal())),
    'text_too_long',
  );
});
