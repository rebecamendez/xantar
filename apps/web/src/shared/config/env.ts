import { z } from 'zod';

const SEEDED_RESTAURANT_ID = '01900000-0000-7000-8000-000000000001';

/** `VAR=` in a shell or in .env sets an empty string: it means "not set", so the default applies. */
const set = <T extends z.ZodType>(schema: T): z.ZodPreprocess<T> =>
  z.preprocess((value) => (value === '' ? undefined : value), schema);

const envSchema = z.object({
  VITE_API_BASE_URL: set(z.string().default('/api')),
  VITE_DEFAULT_RESTAURANT_ID: set(z.uuid().default(SEEDED_RESTAURANT_ID)),
  VITE_DEV_TOKEN: set(z.string().optional()),
  VITE_SYSTEM_TEST_TOKEN: set(z.string().optional()),
});

export interface Env {
  readonly apiBaseUrl: string;
  readonly defaultRestaurantId: string;
  readonly isDev: boolean;
  /** The session token of a developer or a test. Only in development, or in the build the system tests make: Vite copies every `VITE_` variable into the bundle, so no other build may carry one. */
  readonly devToken: string | undefined;
}

/** Throws at startup, naming the variable, instead of failing at the first call that uses it. */
export function parseEnv(raw: Record<string, unknown>, isDev: boolean): Env {
  const vars = envSchema.parse(raw);
  return {
    apiBaseUrl: vars.VITE_API_BASE_URL,
    defaultRestaurantId: vars.VITE_DEFAULT_RESTAURANT_ID,
    isDev,
    devToken: vars.VITE_SYSTEM_TEST_TOKEN ?? (isDev ? vars.VITE_DEV_TOKEN : undefined),
  };
}

// Each variable is read by name: Vite replaces `import.meta.env.X` one by one and drops a dev-only branch,
// but would inline every `VITE_` variable if it saw `import.meta.env` as a whole.
export const env = parseEnv(
  {
    VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
    VITE_DEFAULT_RESTAURANT_ID: import.meta.env.VITE_DEFAULT_RESTAURANT_ID,
    VITE_DEV_TOKEN: import.meta.env.DEV ? import.meta.env.VITE_DEV_TOKEN : undefined,
    VITE_SYSTEM_TEST_TOKEN: import.meta.env.VITE_SYSTEM_TEST_TOKEN,
  },
  import.meta.env.DEV,
);
