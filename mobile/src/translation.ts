const SERVER_URL = 'https://book-reader-translate.emretopal20.workers.dev';
const TIMEOUT_MS = 10_000;
const CACHE_LIMIT = 200;

export const MAX_TEXT_LENGTH = 1500;

/** The language of the text. It is translated to the other one. */
export type BookLanguage = 'de' | 'en';

export type TranslationError =
  | 'invalid_code'
  | 'text_too_long'
  | 'monthly_limit'
  | 'deepl_limit'
  | 'offline'
  | 'unavailable';

export class TranslationFailed extends Error {
  readonly reason: TranslationError;

  constructor(reason: TranslationError) {
    super(reason);
    this.reason = reason;
  }
}

export const ERROR_MESSAGES: Record<TranslationError, string> = {
  invalid_code: 'Your access code was not accepted.',
  text_too_long: 'This is too long to translate at once. Try a shorter passage.',
  monthly_limit: 'Your code has reached its limit for this month.',
  deepl_limit: 'The DeepL quota is used up for now.',
  offline: "Couldn't reach the translation server. Check your connection.",
  unavailable: "The translation server isn't working right now.",
};

export interface TranslationRequest {
  text: string;
  source: BookLanguage;
  /** The text around the selection, which helps DeepL pick the right meaning. */
  context?: string;
}

/** German unless the book says it is in English. */
export function bookLanguage(languages: string[] | undefined): BookLanguage {
  return languages?.[0]?.toLowerCase().startsWith('en') ? 'en' : 'de';
}

const cache = new Map<string, string>();

export async function translate(
  request: TranslationRequest,
  code: string,
  signal: AbortSignal,
): Promise<string> {
  if (request.text.length > MAX_TEXT_LENGTH) throw new TranslationFailed('text_too_long');

  const key = JSON.stringify([request.source, request.text, request.context]);
  const cached = cache.get(key);
  if (cached) return cached;

  const response = await send('/translate', code, signal, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  const { translation } = (await response.json()) as { translation: string };

  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value!);
  cache.set(key, translation);
  return translation;
}

/** Throws a TranslationFailed when the server doesn't accept the code. */
export async function checkCode(code: string): Promise<void> {
  await send('/check', code);
}

async function send(
  path: string,
  code: string,
  signal?: AbortSignal,
  init: { method?: string; headers?: Record<string, string>; body?: string } = {},
): Promise<Response> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, TIMEOUT_MS);
  signal?.addEventListener('abort', abort);

  let response: Response;
  try {
    response = await fetch(SERVER_URL + path, {
      ...init,
      headers: { ...init.headers, Authorization: `Bearer ${code}` },
      signal: controller.signal,
    });
  } catch {
    throw new TranslationFailed('offline');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
  if (response.ok) return response;

  const body = (await response.json().catch(() => null)) as { error?: string } | null;
  const reason = body?.error;
  throw new TranslationFailed(
    reason && Object.hasOwn(ERROR_MESSAGES, reason) ? (reason as TranslationError) : 'unavailable',
  );
}
