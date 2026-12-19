export interface CustomerContact {
  readonly id: string;
  readonly name: string;
  readonly phone: string;
  readonly noShowCount: number;
}

export abstract class CustomerContactsPort {
  /** Leaves out an id with no customer. */
  public abstract findContacts(customerIds: readonly string[]): Promise<CustomerContact[]>;
}
