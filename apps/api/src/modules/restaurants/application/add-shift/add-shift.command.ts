export interface AddShiftCommand {
  readonly restaurantId: string;
  readonly weekday: number;
  readonly opensAt: string;
  readonly closesAt: string;
}

export interface AddShiftResult {
  readonly id: string;
  readonly weekday: number;
  readonly opensAt: string;
  readonly closesAt: string;
}
