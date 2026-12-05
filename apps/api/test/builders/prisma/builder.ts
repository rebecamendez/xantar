export interface PrismaBuilder<TData, TRecord> {
  build(overrides?: Partial<TData>): TData;
  save(overrides?: Partial<TData>): Promise<TRecord>;
}
