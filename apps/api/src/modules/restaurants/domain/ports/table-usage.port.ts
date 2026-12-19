import type { TableUsage } from '../table-usage.js';

export abstract class TableUsagePort {
  public abstract findUpcomingUsage(restaurantId: string, tableId: string): Promise<TableUsage>;
}
