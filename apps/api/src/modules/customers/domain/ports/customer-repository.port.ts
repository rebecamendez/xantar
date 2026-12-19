import type { Customer } from '../customer.js';

export abstract class CustomerRepository {
  public abstract findById(customerId: string): Promise<Customer | null>;

  /** Atomic, so two no-shows at once both count. Returns the new count. */
  public abstract incrementNoShowCount(customerId: string): Promise<number | null>;
}
