export interface ReservationRequest {
  readonly date: string;
  readonly time: string;
  readonly partySize: number;
}

export interface Confirmation {
  readonly tableCode: string;
  readonly date: string;
  readonly time: string;
}

export type Availability = { readonly available: true } | { readonly available: false; readonly reason: string };
