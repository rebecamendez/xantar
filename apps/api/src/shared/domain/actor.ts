/** The caller, for data-dependent rules. Role checks happen before, in each channel. */
export type Actor =
  | { readonly kind: 'customer'; readonly customerId: string }
  | { readonly kind: 'staff' }
  | { readonly kind: 'service_account'; readonly serviceAccountId: string };
