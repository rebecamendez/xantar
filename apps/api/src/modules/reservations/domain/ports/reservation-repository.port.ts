import type { Reservation } from '../reservation.js';
import type { TimeSlot } from '../value-objects/time-slot.js';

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

  /** Every reservation of the customer, in any restaurant and status, the earliest first. */
  public abstract findByCustomer(customerId: string): Promise<Reservation[]>;

  /** Active (pending or confirmed) reservations of the restaurant whose slot overlaps `slot`. */
  public abstract findActiveOverlapping(restaurantId: string, slot: TimeSlot): Promise<Reservation[]>;

  /** Fails with SlotAlreadyTakenError if the table and slot overlap another active reservation, even under concurrency. */
  public abstract save(reservation: Reservation): Promise<void>;
}
