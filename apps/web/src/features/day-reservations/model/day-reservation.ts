export type ReservationStatus = 'pending' | 'confirmed' | 'cancelled' | 'no_show';
export type TableZone = 'dining_room' | 'terrace' | 'bar';

export interface DayReservation {
  readonly id: string;
  readonly time: string;
  readonly partySize: number;
  readonly status: ReservationStatus;
  readonly tableCode: string;
  readonly zone: TableZone;
  readonly customerName: string;
  readonly customerPhone: string;
  readonly customerNoShowCount: number;
}

/** Minutes since it started, or null when it has not. The restaurant's date and time are read as the browser's clock. */
export function minutesSinceStart(date: string, reservation: Pick<DayReservation, 'time'>, now: Date): number | null {
  const elapsed = now.getTime() - new Date(`${date}T${reservation.time}`).getTime();
  return elapsed < 0 ? null : Math.floor(elapsed / 60_000);
}

/** The only kind staff can mark: confirmed, and already started. */
export function canMarkNoShow(date: string, reservation: DayReservation, now: Date): boolean {
  return reservation.status === 'confirmed' && minutesSinceStart(date, reservation, now) !== null;
}
