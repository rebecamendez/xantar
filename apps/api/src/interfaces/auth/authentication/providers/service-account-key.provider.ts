import { ApiKeyProvider, type ApiKeyRecord, AuthenticationRegistry } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';

import { AppConfig } from '../../../../shared/config/app-config.js';
import type { Principal } from '../principal.js';

/** Lets secret scanners recognize a leaked key. */
export const API_KEY_PREFIX = 'xan';

/** Keys are `xan_<id>_<secret>`, stored only as hashes; the base class compares them in constant time. */
@Injectable()
export class ServiceAccountKeyProvider extends ApiKeyProvider<Principal> {
  constructor(
    private readonly config: AppConfig,
    registry: AuthenticationRegistry,
  ) {
    super({ prefix: API_KEY_PREFIX });
    registry.registerProvider(this, { order: 2 });
  }

  protected findKey(id: string): ApiKeyRecord<Principal> | null {
    const key = this.config.serviceAccountKeys.find((candidate) => candidate.id === id);
    if (!key) return null;

    return {
      hash: key.hash,
      user: { kind: 'service_account', serviceAccountId: key.id, name: key.name, restaurantIds: key.restaurantIds },
    };
  }
}
