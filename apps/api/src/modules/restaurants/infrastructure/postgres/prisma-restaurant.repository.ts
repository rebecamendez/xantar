import { Injectable } from '@nestjs/common';

import { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';
import type { Restaurant } from '#modules/restaurants/domain/restaurant.js';
import { TimeZone } from '#modules/restaurants/domain/value-objects/time-zone.js';
import type { Prisma } from '#shared/infrastructure/postgres/generated/client.js';
import { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';

const RESTAURANT_INCLUDE = { shifts: true, tables: true } satisfies Prisma.RestaurantInclude;
type RestaurantRow = Prisma.RestaurantGetPayload<{ include: typeof RESTAURANT_INCLUDE }>;

@Injectable()
export class PrismaRestaurantRepository extends RestaurantRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  public async findById(restaurantId: string): Promise<Restaurant | null> {
    const row = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
      include: RESTAURANT_INCLUDE,
    });
    return row ? this.toDomain(row) : null;
  }

  private toDomain(row: RestaurantRow): Restaurant {
    return {
      id: row.id,
      name: row.name,
      timeZone: TimeZone.of(row.timeZone),
      reservationDurationMinutes: row.reservationDurationMinutes,
      slotIntervalMinutes: row.slotIntervalMinutes,
      noShowThreshold: row.noShowThreshold,
      shifts: row.shifts.map((shift) => ({
        id: shift.id,
        weekday: shift.weekday,
        opensAt: shift.opensAt,
        closesAt: shift.closesAt,
      })),
      tables: row.tables.map((table) => ({
        id: table.id,
        code: table.code,
        capacity: table.capacity,
        zone: table.zone,
      })),
    };
  }
}
