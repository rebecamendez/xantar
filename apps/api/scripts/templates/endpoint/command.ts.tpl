import type { Actor } from '../../../../shared/domain/actor.js';

export interface {{Pascal}}Command {
  readonly actor: Actor;
  readonly restaurantId: string;
}

export interface {{Pascal}}Result {
  readonly id: string;
}
