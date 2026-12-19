import { Policy } from '@nestjs/authorization';

import type { Principal } from '../authentication/principal.js';

@Policy()
export class MyReservationsPolicy {
  /** Only a person with a customer record has reservations of their own. */
  public list(principal: Principal | null): boolean {
    return principal?.kind === 'user' && principal.customerId !== null;
  }
}
