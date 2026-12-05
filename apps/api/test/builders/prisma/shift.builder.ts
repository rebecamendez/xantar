import { CASA_XANTAR, FIRST_SHIFT_WEEKDAY, LUNCH_SHIFT } from '#test/fixtures/casa-xantar.js';

import type { Prisma, Shift as ShiftRow } from '../../../src/shared/infrastructure/postgres/generated/client.js';
import type { PrismaService } from '../../../src/shared/infrastructure/postgres/prisma.service.js';
import type { PrismaBuilder } from './builder.js';
import { nextUuid } from './ids.js';

export class PrismaShiftBuilder implements PrismaBuilder<Prisma.ShiftUncheckedCreateInput, ShiftRow> {
  private readonly id = nextUuid();

  constructor(private readonly prisma: PrismaService) {}

  public build(overrides: Partial<Prisma.ShiftUncheckedCreateInput> = {}): Prisma.ShiftUncheckedCreateInput {
    return {
      id: this.id,
      restaurantId: CASA_XANTAR.id,
      weekday: FIRST_SHIFT_WEEKDAY,
      opensAt: LUNCH_SHIFT.opensAt,
      closesAt: LUNCH_SHIFT.closesAt,
      ...overrides,
    };
  }

  public save(overrides: Partial<Prisma.ShiftUncheckedCreateInput> = {}): Promise<ShiftRow> {
    return this.prisma.shift.create({ data: this.build(overrides) });
  }
}
