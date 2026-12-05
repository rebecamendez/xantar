import { ANA, CASA_XANTAR, exampleTable, SATURDAY_DINNER } from '#test/fixtures/casa-xantar.js';

import type {
  Prisma,
  Reservation as ReservationRow,
} from '../../../src/shared/infrastructure/postgres/generated/client.js';
import type { PrismaService } from '../../../src/shared/infrastructure/postgres/prisma.service.js';
import type { PrismaBuilder } from './builder.js';
import { nextUuid } from './ids.js';

const defaultTable = exampleTable('T1');

export class PrismaReservationBuilder implements PrismaBuilder<Prisma.ReservationUncheckedCreateInput, ReservationRow> {
  private readonly id = nextUuid();

  constructor(private readonly prisma: PrismaService) {}

  public build(
    overrides: Partial<Prisma.ReservationUncheckedCreateInput> = {},
  ): Prisma.ReservationUncheckedCreateInput {
    return {
      id: this.id,
      restaurantId: CASA_XANTAR.id,
      tableId: defaultTable.id,
      customerId: ANA.id,
      partySize: 2,
      startsAt: new Date(SATURDAY_DINNER.startsAt),
      endsAt: new Date(SATURDAY_DINNER.endsAt),
      status: 'confirmed',
      ...overrides,
    };
  }

  public save(overrides: Partial<Prisma.ReservationUncheckedCreateInput> = {}): Promise<ReservationRow> {
    return this.prisma.reservation.create({ data: this.build(overrides) });
  }
}
