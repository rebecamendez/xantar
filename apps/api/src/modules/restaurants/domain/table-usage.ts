/** What the reservations still to come ask of one table. */
export interface TableUsage {
  readonly reservations: number;
  readonly largestPartySize: number;
}
