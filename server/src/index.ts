export interface Env {
  DEEPL_API_KEY: string;
  /** `name:code` pairs separated by commas, e.g. `yunus:abc, friend:def`. */
  ACCESS_CODES: string;
  MONTHLY_CHARACTERS_PER_CODE: number;
  USAGE: KVNamespace;
}

const MAX_TEXT_LENGTH = 1500;
const MAX_CONTEXT_LENGTH = 2000;
const TARGETS: Record<string, string> = { de: 'EN-US', en: 'DE' };
const USAGE_TTL_SECONDS = 62 * 24 * 60 * 60;

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (!env.DEEPL_API_KEY || !env.ACCESS_CODES) return fail(500, 'not_configured');

    const name = await findCodeOwner(request.headers.get('Authorization'), env.ACCESS_CODES);
    if (!name) return fail(401, 'invalid_code');

    const { pathname } = new URL(request.url);
    if (request.method === 'GET' && pathname === '/check') return Response.json({ ok: true });
    if (request.method === 'POST' && pathname === '/translate') {
      return translate(request, env, ctx, name);
    }
    return fail(404, 'not_found');
  },
};

async function translate(
  request: Request,
  env: Env,
  ctx: ExecutionContext,
  name: string,
): Promise<Response> {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  const source = typeof body?.source === 'string' ? body.source : '';
  const context = typeof body?.context === 'string' ? body.context : undefined;

  if (!text || !Object.hasOwn(TARGETS, source)) return fail(400, 'bad_request');
  if (text.length > MAX_TEXT_LENGTH) return fail(413, 'text_too_long');

  const usageKey = `${new Date().toISOString().slice(0, 7)}:${name}`;
  const used = Number(await env.USAGE.get(usageKey)) || 0;
  if (used + text.length > env.MONTHLY_CHARACTERS_PER_CODE) return fail(429, 'monthly_limit');

  // Keys of DeepL's free plan end in ":fx" and only work on its free host.
  const host = env.DEEPL_API_KEY.endsWith(':fx') ? 'api-free.deepl.com' : 'api.deepl.com';
  const response = await fetch(`https://${host}/v2/translate`, {
    method: 'POST',
    headers: {
      Authorization: `DeepL-Auth-Key ${env.DEEPL_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text: [text],
      source_lang: source.toUpperCase(),
      target_lang: TARGETS[source],
      context: context?.slice(0, MAX_CONTEXT_LENGTH),
    }),
  });

  if (response.status === 456) return fail(429, 'deepl_limit');
  if (response.status === 429) return fail(503, 'busy');
  if (!response.ok) {
    console.error('DeepL answered', response.status, response.headers.get('X-Trace-ID'));
    return fail(502, 'translation_failed');
  }

  const data = (await response.json()) as { translations?: { text: string }[] };
  const translation = data.translations?.[0]?.text;
  if (!translation) return fail(502, 'translation_failed');

  // KV takes about one write a second per key, so a quick burst may be undercounted. That is
  // fine for a limit whose job is to stop one code from using up the whole DeepL quota.
  ctx.waitUntil(
    env.USAGE.put(usageKey, String(used + text.length), {
      expirationTtl: USAGE_TTL_SECONDS,
    }).catch(error => console.warn('Usage was not saved', error)),
  );

  return Response.json({ translation });
}

/** The name the bearer code belongs to, or null when it matches none. */
async function findCodeOwner(header: string | null, codes: string): Promise<string | null> {
  const given = header?.match(/^Bearer (.+)$/)?.[1].trim();
  if (!given) return null;

  // Hashes are compared, so timing says nothing about how much of a code was right.
  const givenHash = await sha256(given);
  let owner: string | null = null;
  for (const entry of codes.split(',')) {
    const separator = entry.indexOf(':');
    if (separator < 0) continue;
    const name = entry.slice(0, separator).trim();
    const code = entry.slice(separator + 1).trim();
    if (name && code && (await sha256(code)) === givenHash) owner = name;
  }
  return owner;
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function fail(status: number, error: string): Response {
  return Response.json({ error }, { status });
}
