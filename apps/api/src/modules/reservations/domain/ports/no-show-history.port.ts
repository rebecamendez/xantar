export abstract class NoShowHistoryPort {
  public abstract findNoShowCount(customerId: string): Promise<number | null>;
}
