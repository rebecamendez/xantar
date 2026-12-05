export interface Customer {
  readonly id: string;
  /** The `sub` of the user's token, when the customer is a logged-in user. */
  readonly userId: string | null;
  readonly name: string;
  readonly email: string | null;
  readonly phone: string;
  readonly noShowCount: number;
}
