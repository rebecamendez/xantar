import { Injectable } from '@nestjs/common';

import { RestaurantRepository } from '#modules/restaurants/domain/ports/restaurant-repository.port.js';
import { TableCodeTakenError } from '#modules/restaurants/domain/restaurant.errors.js';
import type { Restaurant, Shift, Table } from '#modules/restaurants/domain/restaurant.js';
import { TimeZone } from '#modules/restaurants/domain/value-objects/time-zone.js';
import type { Prisma } from '#shared/infrastructure/postgres/generated/client.js';
import { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';
import { isConstraintViolation } from '#shared/infrastructure/postgres/prisma-mapping.js';

const TABLE_CODE_CONSTRAINT = 'tables_restaurant_id_code_key';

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

  public async addShift(restaurantId: string, shift: Shift): Promise<void> {
    await this.prisma.shift.create({ data: { ...shift, restaurantId } });
  }

  public async removeShift(restaurantId: string, shiftId: string): Promise<boolean> {
    const { count } = await this.prisma.shift.deleteMany({ where: { id: shiftId, restaurantId } });
    return count > 0;
  }

  public async addTable(restaurantId: string, table: Table): Promise<void> {
    try {
      await this.prisma.table.create({ data: { ...table, restaurantId } });
    } catch (error) {
      if (isConstraintViolation(error, TABLE_CODE_CONSTRAINT)) throw new TableCodeTakenError(table.code);
      throw error;
    }
  }

  public async updateTable(restaurantId: string, table: Table): Promise<void> {
    const { id, ...fields } = table;
    try {
      await this.prisma.table.updateMany({ where: { id, restaurantId }, data: fields });
    } catch (error) {
      if (isConstraintViolation(error, TABLE_CODE_CONSTRAINT)) throw new TableCodeTakenError(table.code);
      throw error;
    }
  }

  public async removeTable(restaurantId: string, tableId: string): Promise<void> {
    await this.prisma.table.deleteMany({ where: { id: tableId, restaurantId } });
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
