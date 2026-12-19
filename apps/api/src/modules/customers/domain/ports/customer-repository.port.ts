import type { Customer } from '../customer.js';

export abstract class CustomerRepository {
  public abstract findById(customerId: string): Promise<Customer | null>;

  public abstract findByIds(customerIds: readonly string[]): Promise<Customer[]>;

  /** Atomic, so two no-shows at once both count. */
  public abstract incrementNoShowCount(customerId: string): Promise<number | null>;
}
