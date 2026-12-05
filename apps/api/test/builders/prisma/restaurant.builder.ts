import { CASA_XANTAR } from '#test/fixtures/casa-xantar.js';

import type {
  Prisma,
  Restaurant as RestaurantRow,
} from '../../../src/shared/infrastructure/postgres/generated/client.js';
import type { PrismaService } from '../../../src/shared/infrastructure/postgres/prisma.service.js';
import type { PrismaBuilder } from './builder.js';

export class PrismaRestaurantBuilder implements PrismaBuilder<Prisma.RestaurantUncheckedCreateInput, RestaurantRow> {
  constructor(private readonly prisma: PrismaService) {}

  public build(overrides: Partial<Prisma.RestaurantUncheckedCreateInput> = {}): Prisma.RestaurantUncheckedCreateInput {
    return {
      id: CASA_XANTAR.id,
      name: CASA_XANTAR.name,
      timeZone: CASA_XANTAR.timeZone,
      reservationDurationMinutes: CASA_XANTAR.reservationDurationMinutes,
      slotIntervalMinutes: CASA_XANTAR.slotIntervalMinutes,
      noShowThreshold: CASA_XANTAR.noShowThreshold,
      ...overrides,
    };
  }

  public save(overrides: Partial<Prisma.RestaurantUncheckedCreateInput> = {}): Promise<RestaurantRow> {
    return this.prisma.restaurant.create({ data: this.build(overrides) });
  }
}
