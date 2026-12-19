export interface GetTableUsageQuery {
  readonly restaurantId: string;
  readonly tableId: string;
}

export interface GetTableUsageResult {
  readonly reservations: number;
  readonly largestPartySize: number;
}
