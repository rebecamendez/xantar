export interface GetCustomerQuery {
  readonly customerId: string;
}

export interface GetCustomerResult {
  readonly id: string;
  readonly name: string;
  readonly noShowCount: number;
}
