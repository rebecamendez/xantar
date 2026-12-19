export interface AddNoShowToHistoryCommand {
  readonly customerId: string;
}

export interface AddNoShowToHistoryResult {
  readonly noShowCount: number;
}
