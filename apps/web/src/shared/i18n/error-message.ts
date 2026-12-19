import type { TFunction } from 'i18next';

import { ApiError } from '../api/problem';
import { en, type MessageKey } from './locales/en';

const KNOWN_KEYS: ReadonlySet<string> = new Set(Object.keys(en));

function isMessageKey(key: string): key is MessageKey {
  return KNOWN_KEYS.has(key);
}

/** The message of an error `code` the API sent as a reason, not as an error. A code we do not know gets the generic one. */
export function codeMessage(code: string, t: TFunction): string {
  const byCode = `error.code.${code}`;
  return t(isMessageKey(byCode) ? byCode : 'error.unknown');
}

/** The most specific message we have: by `code`, then by HTTP status, then a generic one. */
export function errorMessage(error: unknown, t: TFunction): string {
  if (!(error instanceof ApiError)) return t('error.unknown');
  const { code, status } = error.problem;
  const byCode = `error.code.${code ?? ''}`;
  if (isMessageKey(byCode)) return t(byCode);
  const byStatus = `error.status.${String(status)}`;
  return t(isMessageKey(byStatus) ? byStatus : 'error.unknown');
}
