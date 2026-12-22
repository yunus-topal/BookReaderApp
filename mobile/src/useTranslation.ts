import { useEffect, useState } from 'react';
import {
  translate,
  TranslationFailed,
  type TranslationError,
  type TranslationRequest,
} from './translation';

// Long enough to skip most of the in-between selections while a handle is dragged.
const SETTLE_MS = 250;

export type TranslationState =
  | { status: 'loading' }
  | { status: 'done'; translation: string }
  | { status: 'failed'; error: TranslationError };

export function useTranslation(request: TranslationRequest, code: string | null) {
  const { text, source, context } = request;
  const [state, setState] = useState<TranslationState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!code) return;
    setState({ status: 'loading' });

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      let next: TranslationState;
      try {
        next = {
          status: 'done',
          translation: await translate({ text, source, context }, code, controller.signal),
        };
      } catch (e) {
        next = { status: 'failed', error: e instanceof TranslationFailed ? e.reason : 'unavailable' };
      }
      if (!controller.signal.aborted) setState(next);
    }, SETTLE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text, source, context, code, attempt]);

  return { state, retry: () => setAttempt(n => n + 1) };
}
