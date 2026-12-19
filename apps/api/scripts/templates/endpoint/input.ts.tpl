import type { Actor } from '#shared/domain/actor.js';

export interface {{Pascal}}{{Kind}} {
  readonly actor: Actor;
  readonly restaurantId: string;{{pageQueryFields}}
}

export interface {{Pascal}}Result {
  readonly id: string;{{pageResultFields}}
}
