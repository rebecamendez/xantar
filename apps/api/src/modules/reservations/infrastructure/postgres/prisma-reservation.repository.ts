import { Injectable } from '@nestjs/common';

import {
  type CustomerReservationsPageQuery,
  ReservationRepository,
} from '#modules/reservations/domain/ports/reservation-repository.port.js';
import { SlotAlreadyTakenError } from '#modules/reservations/domain/reservation.errors.js';
import { ACTIVE_STATUSES, Reservation } from '#modules/reservations/domain/reservation.js';
import { PartySize } from '#modules/reservations/domain/value-objects/party-size.js';
import { TimeSlot } from '#modules/reservations/domain/value-objects/time-slot.js';
import type { Page } from '#shared/domain/page.js';
import type { Prisma, Reservation as ReservationRow } from '#shared/infrastructure/postgres/generated/client.js';
import { PrismaService } from '#shared/infrastructure/postgres/prisma.service.js';
import { isConstraintViolation, toDate, toInstant } from '#shared/infrastructure/postgres/prisma-mapping.js';

/** Exclusion constraint, hand-written at the end of the init migration. */
const NO_OVERLAP_CONSTRAINT = 'reservations_no_overlap';
type ReservationData = Omit<ReservationRow, 'createdAt' | 'updatedAt'>;

@Injectable()
export class PrismaReservationRepository extends ReservationRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  public async findById(restaurantId: string, reservationId: string): Promise<Reservation | null> {
    const row = await this.prisma.reservation.findFirst({ where: { id: reservationId, restaurantId } });
    return row ? this.toDomain(row) : null;
  }

  public async findByIdForUpdate(restaurantId: string, reservationId: string): Promise<Reservation | null> {
    const database = this.prisma.client;
    await database.$queryRaw`
      SELECT id FROM reservations
      WHERE id = ${reservationId}::uuid AND restaurant_id = ${restaurantId}::uuid
      FOR UPDATE`;
    const row = await database.reservation.findFirst({ where: { id: reservationId, restaurantId } });
    return row ? this.toDomain(row) : null;
  }

  public async findStartingBetween(
    restaurantId: string,
    from: Temporal.Instant,
    to: Temporal.Instant,
  ): Promise<Reservation[]> {
    const rows = await this.prisma.reservation.findMany({
      where: { restaurantId, startsAt: { gte: toDate(from), lt: toDate(to) } },
      orderBy: { startsAt: 'asc' },
    });
    return rows.map((row) => this.toDomain(row));
  }

  public async findPageByCustomer(
    customerId: string,
    { when, now, limit, after }: CustomerReservationsPageQuery,
  ): Promise<Page<Reservation>> {
    const upcoming = when === 'upcoming';
    const direction = upcoming ? 'asc' : 'desc';
    const beyond = upcoming ? 'gt' : 'lt';
    const filters: Prisma.ReservationWhereInput[] = [
      { customerId, startsAt: upcoming ? { gte: toDate(now) } : { lt: toDate(now) } },
    ];
    if (after) {
      const start = toDate(after.start);
      filters.push({ OR: [{ startsAt: { [beyond]: start } }, { startsAt: start, id: { [beyond]: after.id } }] });
    }
    // One row more than asked says whether there is a next page.
    const rows = await this.prisma.reservation.findMany({
      where: { AND: filters },
      orderBy: [{ startsAt: direction }, { id: direction }],
      take: limit + 1,
    });
    const last = rows[limit - 1];
    return {
      items: rows.slice(0, limit).map((row) => this.toDomain(row)),
      next: rows.length > limit && last ? { start: toInstant(last.startsAt), id: last.id } : null,
    };
  }

  public async findActiveOverlapping(restaurantId: string, slot: TimeSlot): Promise<Reservation[]> {
    const rows = await this.prisma.reservation.findMany({
      where: {
        restaurantId,
        status: { in: [...ACTIVE_STATUSES] },
        // Half-open overlap: starts before the slot ends and ends after it starts.
        startsAt: { lt: toDate(slot.end) },
        endsAt: { gt: toDate(slot.start) },
      },
    });
    return rows.map((row) => this.toDomain(row));
  }

  public async findActiveOfTableEndingAfter(
    restaurantId: string,
    tableId: string,
    after: Temporal.Instant,
  ): Promise<Reservation[]> {
    const rows = await this.prisma.reservation.findMany({
      where: { restaurantId, tableId, status: { in: [...ACTIVE_STATUSES] }, endsAt: { gt: toDate(after) } },
    });
    return rows.map((row) => this.toDomain(row));
  }

  public async save(reservation: Reservation): Promise<void> {
    const data = this.toPersistence(reservation);
    try {
      await this.prisma.client.reservation.upsert({ where: { id: data.id }, create: data, update: data });
    } catch (error) {
      if (isConstraintViolation(error, NO_OVERLAP_CONSTRAINT)) throw new SlotAlreadyTakenError();
      throw error;
    }
  }

  private toDomain(row: ReservationRow): Reservation {
    return Reservation.restore({
      id: row.id,
      restaurantId: row.restaurantId,
      tableId: row.tableId,
      customerId: row.customerId,
      partySize: PartySize.of(row.partySize),
      slot: TimeSlot.restore(toInstant(row.startsAt), toInstant(row.endsAt)),
      status: row.status,
    });
  }

  private toPersistence(reservation: Reservation): ReservationData {
    return {
      id: reservation.id,
      restaurantId: reservation.restaurantId,
      tableId: reservation.tableId,
      customerId: reservation.customerId,
      partySize: reservation.partySize.value,
      startsAt: toDate(reservation.slot.start),
      endsAt: toDate(reservation.slot.end),
      status: reservation.status,
    };
  }
}
