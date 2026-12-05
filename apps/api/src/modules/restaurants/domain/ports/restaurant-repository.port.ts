import type { Restaurant } from '../restaurant.js';

export abstract class RestaurantRepository {
  public abstract findById(restaurantId: string): Promise<Restaurant | null>;
}
