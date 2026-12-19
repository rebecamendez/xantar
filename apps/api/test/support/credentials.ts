import { ApiKeyProvider, type Duration, type GeneratedApiKey, JwtSigner } from '@nestjs/authentication';

import type { Membership } from '../../src/interfaces/auth/authentication/principal.js';
import { API_KEY_PREFIX } from '../../src/interfaces/auth/authentication/providers/service-account-key.provider.js';

/** Test-only JWT settings: startTestApp() configures the app with the same ones. */
export const TEST_JWT = {
  secret: 'e2e-tests-secret-0123456789abcdef0123456', // gitleaks:allow (fake, test-only)
  issuer: 'xantar',
  audience: 'xantar-api',
} as const;

export interface UserTokenClaims {
  readonly sub: string;
  readonly customerId?: string;
  readonly memberships?: readonly Membership[];
}

/** How a token is signed. Tests override a field to forge a token from somewhere else. */
export interface TokenSigning {
  readonly secret?: string;
  readonly issuer?: string;
  readonly audience?: string;
  readonly issuedAt?: Date;
  readonly ttl?: Duration;
}

export function userToken(claims: UserTokenClaims, signedWith: TokenSigning = {}): string {
  const { secret, issuer, audience, issuedAt, ttl } = { ...TEST_JWT, ...signedWith };
  const signer = new JwtSigner({
    key: secret,
    issuer,
    audience,
    ...(ttl && { ttl }),
    ...(issuedAt && { now: (): number => issuedAt.getTime() }),
  });
  return signer.sign({ ...claims, memberships: claims.memberships ?? [] });
}

/** Generates real keys with the package's own format and hash. */
class ApiKeyMaker extends ApiKeyProvider<never> {
  constructor() {
    super({ prefix: API_KEY_PREFIX });
  }

  protected findKey(): null {
    return null;
  }
}

export function newServiceAccountKey(): GeneratedApiKey {
  return new ApiKeyMaker().generate();
}
