import { tokenStore } from '../auth/token-store';
import { env } from '../config/env';
import { ApiError, toProblem } from './problem';

const BASE_URL = env.apiBaseUrl;

/** An error can come from the proxy, as HTML: then there is no body, and the status alone says what happened. */
function parseJson(text: string): unknown {
  try {
    return text ? JSON.parse(text) : undefined;
  } catch {
    return undefined;
  }
}

/** Orval's mutator: every generated call goes through here. Non-2xx answers throw an ApiError. */
export const httpClient = async <T>(url: string, init: RequestInit): Promise<T> => {
  const headers = new Headers(init.headers);
  const token = tokenStore.getState().token;
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${BASE_URL}${url}`, { ...init, headers });
  const text = await response.text();
  const body = parseJson(text);

  if (response.status === 401) tokenStore.getState().setToken(null);
  if (!response.ok) throw new ApiError(toProblem(body, response.status));
  // Orval's generated types promise `{ data, status, headers }`: this is the one cast, at the boundary.
  const result: unknown = { data: body, status: response.status, headers: response.headers };
  return result as T;
};
