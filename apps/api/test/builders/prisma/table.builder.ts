import type { Prisma, Table as TableRow } from '#shared/infrastructure/postgres/generated/client.js';
import type { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';
import { CASA_XANTAR, exampleTable } from '#test/fixtures/casa-xantar.js';

import type { PrismaBuilder } from './builder.js';
import { nextUuid } from './ids.js';

const defaultTable = exampleTable('T1');

export class PrismaTableBuilder implements PrismaBuilder<Prisma.TableUncheckedCreateInput, TableRow> {
  private readonly id = nextUuid();

  constructor(private readonly prisma: PrismaService) {}

  public build(overrides: Partial<Prisma.TableUncheckedCreateInput> = {}): Prisma.TableUncheckedCreateInput {
    return {
      id: this.id,
      restaurantId: CASA_XANTAR.id,
      code: defaultTable.code,
      capacity: defaultTable.capacity,
      zone: defaultTable.zone,
      ...overrides,
    };
  }

  public save(overrides: Partial<Prisma.TableUncheckedCreateInput> = {}): Promise<TableRow> {
    return this.prisma.table.create({ data: this.build(overrides) });
  }
}
