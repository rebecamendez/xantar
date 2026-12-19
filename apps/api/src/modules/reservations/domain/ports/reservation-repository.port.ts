import type { Page, PageCursor } from '#shared/domain/page.js';

import type { Reservation } from '../reservation.js';
import type { TimeSlot } from '../value-objects/time-slot.js';

export const RESERVATION_TIMINGS = ['upcoming', 'past'] as const;
export type ReservationTiming = (typeof RESERVATION_TIMINGS)[number];

export interface CustomerReservationsPageQuery {
  readonly when: ReservationTiming;
  readonly now: Temporal.Instant;
  readonly limit: number;
  readonly after: PageCursor | null;
}

export abstract class ReservationRepository {
  /** A reservation of the restaurant, in any status. */
  public abstract findById(restaurantId: string, reservationId: string): Promise<Reservation | null>;

  /** Locks the row until the transaction ends, so a second caller waits. */
  public abstract findByIdForUpdate(restaurantId: string, reservationId: string): Promise<Reservation | null>;

  /** Reservations of the restaurant that start in [from, to), in any status, the earliest first. */
  public abstract findStartingBetween(
    restaurantId: string,
    from: Temporal.Instant,
    to: Temporal.Instant,
  ): Promise<Reservation[]>;

  /** A page of the customer's reservations, in any restaurant and status: upcoming ones (from `now`) soonest first, past ones most recent first. */
  public abstract findPageByCustomer(
    customerId: string,
    query: CustomerReservationsPageQuery,
  ): Promise<Page<Reservation>>;

  /** Active (pending or confirmed) reservations of the restaurant whose slot overlaps `slot`. */
  public abstract findActiveOverlapping(restaurantId: string, slot: TimeSlot): Promise<Reservation[]>;

  /** Active reservations of one table that have not ended by `after`. */
  public abstract findActiveOfTableEndingAfter(
    restaurantId: string,
    tableId: string,
    after: Temporal.Instant,
  ): Promise<Reservation[]>;

  /** Fails with SlotAlreadyTakenError if the table and slot overlap another active reservation, even under concurrency. */
  public abstract save(reservation: Reservation): Promise<void>;
}
