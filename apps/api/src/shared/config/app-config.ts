import { z } from 'zod';

// What each variable means and how to generate its value: .env.example.

export interface ServiceAccountKey {
  readonly id: string;
  readonly hash: string; // SHA-256 of the whole key, base64url: never the key itself.
  readonly name: string;
}

const LOG_LEVELS = ['debug', 'info', 'warn', 'error'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

/** The shapes `pnpm dev:api-key` prints, so a pasted secret or a cut-off hash fails at startup instead of never matching. */
const KEY_ID = /^[0-9a-f]{16}$/;
const SHA256_BASE64URL = /^[A-Za-z0-9_-]{43}$/;

const serviceAccountKey = z
  .string()
  .transform((entry) => entry.split(':').map((part) => part.trim()))
  .pipe(z.tuple([z.string().regex(KEY_ID), z.string().regex(SHA256_BASE64URL), z.string().min(1)]))
  .transform(([id, hash, name]): ServiceAccountKey => ({ id, hash, name }));

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  JWT_SECRET: z.string().min(32),
  JWT_ISSUER: z.string().default('xantar'),
  JWT_AUDIENCE: z.string().default('xantar-api'),
  SERVICE_ACCOUNT_KEYS: z
    .string()
    .default('')
    .transform((value) => value.split(';').filter((entry) => entry.trim() !== ''))
    .pipe(z.array(serviceAccountKey))
    .refine(
      (keys) => new Set(keys.map((key) => key.id)).size === keys.length,
      'Each service account key id must be unique',
    ),
  API_DOCS_ENABLED: z.stringbool().default(false),
  RESPONSE_VALIDATION_ENABLED: z.stringbool().default(true),
  LOG_LEVEL: z.enum(LOG_LEVELS).default('info'),
  LOG_PRETTY: z.stringbool().default(false),
});

/** Parsed once at startup, so the app refuses to boot with an invalid env. */
export class AppConfig {
  public readonly port: number;
  public readonly databaseUrl: string;
  public readonly jwt: { readonly secret: string; readonly issuer: string; readonly audience: string };
  public readonly serviceAccountKeys: readonly ServiceAccountKey[];
  public readonly apiDocsEnabled: boolean;
  public readonly responseValidationEnabled: boolean;
  public readonly logLevel: LogLevel;
  public readonly logPretty: boolean;

  constructor(env: NodeJS.ProcessEnv) {
    const parsed = envSchema.parse(env);
    this.port = parsed.PORT;
    this.databaseUrl = parsed.DATABASE_URL;
    this.jwt = { secret: parsed.JWT_SECRET, issuer: parsed.JWT_ISSUER, audience: parsed.JWT_AUDIENCE };
    this.serviceAccountKeys = parsed.SERVICE_ACCOUNT_KEYS;
    this.apiDocsEnabled = parsed.API_DOCS_ENABLED;
    this.responseValidationEnabled = parsed.RESPONSE_VALIDATION_ENABLED;
    this.logLevel = parsed.LOG_LEVEL;
    this.logPretty = parsed.LOG_PRETTY;
  }
}
