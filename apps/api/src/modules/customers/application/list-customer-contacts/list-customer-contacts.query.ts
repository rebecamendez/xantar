export interface ListCustomerContactsQuery {
  readonly customerIds: readonly string[];
}

export interface CustomerContact {
  readonly id: string;
  readonly name: string;
  readonly phone: string;
  readonly noShowCount: number;
}

export interface ListCustomerContactsResult {
  readonly customers: readonly CustomerContact[];
}
