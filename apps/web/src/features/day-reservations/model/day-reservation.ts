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

/** Read in the browser's time zone, as the page has no restaurant time zone. */
export function minutesSinceStart(date: string, reservation: Pick<DayReservation, 'time'>, now: Date): number | null {
  const elapsed = now.getTime() - new Date(`${date}T${reservation.time}`).getTime();
  return elapsed < 0 ? null : Math.floor(elapsed / 60_000);
}

export function canMarkNoShow(date: string, reservation: DayReservation, now: Date): boolean {
  return reservation.status === 'confirmed' && minutesSinceStart(date, reservation, now) !== null;
}
