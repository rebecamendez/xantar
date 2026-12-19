export abstract class NoShowHistoryPort {
  public abstract findNoShowCount(customerId: string): Promise<number | null>;

  /** Adds one to the customer's no-shows. Fails with CustomerNotFoundError if there is no such customer. */
  public abstract addNoShow(customerId: string): Promise<void>;
}
