export interface RemoveShiftCommand {
  readonly restaurantId: string;
  readonly shiftId: string;
}

export interface RemoveShiftResult {
  readonly id: string;
}
