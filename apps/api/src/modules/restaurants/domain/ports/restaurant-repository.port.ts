import type { Restaurant, Shift, Table } from '../restaurant.js';

export abstract class RestaurantRepository {
  public abstract findById(restaurantId: string): Promise<Restaurant | null>;
  public abstract addShift(restaurantId: string, shift: Shift): Promise<void>;
  /** Answers whether the shift existed in that restaurant. */
  public abstract removeShift(restaurantId: string, shiftId: string): Promise<boolean>;
  public abstract addTable(restaurantId: string, table: Table): Promise<void>;
  public abstract updateTable(restaurantId: string, table: Table): Promise<void>;
  public abstract removeTable(restaurantId: string, tableId: string): Promise<void>;
}
