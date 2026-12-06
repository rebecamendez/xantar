import { HttpStatus } from '@nestjs/common';

/** Our own codes, the same on every channel, so the auth packages' codes and the denying policy stay out of the contract. */
export const AUTH_CODE_BY_STATUS: Partial<Record<number, string>> = {
  [HttpStatus.UNAUTHORIZED]: 'auth.unauthenticated',
  [HttpStatus.FORBIDDEN]: 'auth.forbidden',
};
