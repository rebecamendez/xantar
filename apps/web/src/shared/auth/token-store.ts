import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';

import { env } from '../config/env';

interface TokenState {
  readonly token: string | null;
  readonly setToken: (token: string | null) => void;
}

// A plain store, not React context: the HTTP client reads the token outside React, and it changes rarely.
export const tokenStore = createStore<TokenState>()((set) => ({
  token: env.devToken ?? null,
  setToken: (token) => {
    set({ token });
  },
}));

export function useToken(): string | null {
  return useStore(tokenStore, (state) => state.token);
}
