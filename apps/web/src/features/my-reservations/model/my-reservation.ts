export type ReservationStatus = 'pending' | 'confirmed' | 'cancelled' | 'no_show';
export type TableZone = 'dining_room' | 'terrace' | 'bar';

/** Which reservations a list holds: those still to come, or those already started. */
export type ReservationTiming = 'upcoming' | 'past';

export interface MyReservation {
  readonly id: string;
  readonly restaurantId: string;
  readonly restaurantName: string;
  readonly date: string;
  readonly time: string;
  readonly partySize: number;
  readonly status: ReservationStatus;
  readonly tableCode: string;
  readonly zone: TableZone;
}

/** A reservation that still holds its table: the only kind that can be cancelled. */
export function isActive({ status }: Pick<MyReservation, 'status'>): boolean {
  return status === 'pending' || status === 'confirmed';
}
