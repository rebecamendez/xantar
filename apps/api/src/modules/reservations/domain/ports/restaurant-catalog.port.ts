import type { BookableRestaurant } from '../bookable-restaurant.js';

export abstract class RestaurantCatalogPort {
  public abstract findBookableRestaurant(restaurantId: string): Promise<BookableRestaurant | null>;
}
