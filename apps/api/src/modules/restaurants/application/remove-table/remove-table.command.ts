export interface RemoveTableCommand {
  readonly restaurantId: string;
  readonly tableId: string;
}

export interface RemoveTableResult {
  readonly id: string;
}
