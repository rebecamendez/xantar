import { CustomerBlockedError } from '../reservation.errors.js';

export function assertCustomerCanBook(noShowCount: number, noShowThreshold: number): void {
  if (noShowCount >= noShowThreshold) throw new CustomerBlockedError();
}
