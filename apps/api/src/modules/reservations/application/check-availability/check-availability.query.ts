import type { TableZone } from '#modules/reservations/domain/bookable-restaurant.js';
import type {
  MisalignedStartTimeError,
  NoTableAvailableError,
  OutsideOpenShiftError,
  PartyTooLargeError,
  ReservationInThePastError,
} from '#modules/reservations/domain/reservation.errors.js';
import type { Actor } from '#shared/domain/actor.js';

export type { Actor, TableZone };
export { TABLE_ZONES } from '#modules/reservations/domain/bookable-restaurant.js';

type UnavailableError =
  | ReservationInThePastError
  | MisalignedStartTimeError
  | OutsideOpenShiftError
  | PartyTooLargeError
  | NoTableAvailableError;

/** Reservation refusals answered as a reason, not an error. */
export const UNAVAILABLE_REASONS = [
  'reservation.in_the_past',
  'reservation.misaligned_start_time',
  'reservation.outside_open_shift',
  'reservation.party_too_large',
  'reservation.no_table_available',
] as const satisfies readonly UnavailableError['code'][];
export type UnavailableReason = (typeof UNAVAILABLE_REASONS)[number];

export interface CheckAvailabilityQuery {
  readonly actor: Actor;
  readonly restaurantId: string;
  readonly partySize: number;
  readonly date: string; // YYYY-MM-DD, restaurant's time zone
  readonly time: string; // HH:mm, restaurant's time zone
  readonly zone?: TableZone | undefined;
  /** A reservation to leave out when counting busy tables, so one being changed does not compete with itself. */
  readonly ignoreReservationId?: string | undefined;
}

export type CheckAvailabilityResult =
  { readonly available: true } | { readonly available: false; readonly reason: UnavailableReason };
