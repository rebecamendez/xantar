import type { Customer } from '../customer.js';

export abstract class CustomerRepository {
  public abstract findById(customerId: string): Promise<Customer | null>;
}
