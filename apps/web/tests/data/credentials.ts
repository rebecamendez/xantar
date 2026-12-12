interface UserTokenClaims {
  readonly sub?: string;
  readonly customerId?: string;
  readonly memberships?: readonly { readonly restaurantId: string; readonly role: string }[];
}

/** A token the web can read but the API would reject: enough when the API is mocked. */
export function userToken(claims: UserTokenClaims = {}): string {
  const encode = (value: object): string => Buffer.from(JSON.stringify(value)).toString('base64url');
  const payload = {
    sub: 'user-test',
    customerId: '01900000-0000-7000-8000-000000000101',
    memberships: [{ restaurantId: '01900000-0000-7000-8000-000000000001', role: 'customer' }],
    ...claims,
  };
  return `${encode({ alg: 'none' })}.${encode(payload)}.signature`;
}
