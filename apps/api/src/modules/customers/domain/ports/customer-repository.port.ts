import type { Customer } from '../customer.js';

export abstract class CustomerRepository {
  public abstract findById(customerId: string): Promise<Customer | null>;

  /** Adds one to the customer's no-show count, atomically, and returns the new count. Null if there is no such customer. */
  public abstract incrementNoShowCount(customerId: string): Promise<number | null>;
}
