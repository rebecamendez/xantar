/** Runs several writes as one: they all happen, or none does. Nested calls join the one already open. */
export abstract class UnitOfWork {
  public abstract run<T>(work: () => Promise<T>): Promise<T>;
}
