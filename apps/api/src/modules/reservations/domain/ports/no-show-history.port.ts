export abstract class NoShowHistoryPort {
  public abstract findNoShowCount(customerId: string): Promise<number | null>;

  /** Fails with CustomerNotFoundError if there is no such customer. */
  public abstract addNoShow(customerId: string): Promise<void>;
}
