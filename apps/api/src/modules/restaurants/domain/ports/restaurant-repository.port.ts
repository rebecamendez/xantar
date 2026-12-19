import type { Restaurant, Shift } from '../restaurant.js';

export abstract class RestaurantRepository {
  public abstract findById(restaurantId: string): Promise<Restaurant | null>;
  public abstract addShift(restaurantId: string, shift: Shift): Promise<void>;
  /** Answers whether the shift existed in that restaurant. */
  public abstract removeShift(restaurantId: string, shiftId: string): Promise<boolean>;
}
