# Get customer

Returns a customer's name and no-show count, never their contact details, or `null` when they do not exist.

- **Who:** other modules only. `reservations` calls it through its `NoShowHistoryAdapter`.
- **Entry points:** none yet.
- **Changes:** nothing.
- **Scenarios:** [get-customer.use-case.unit.test.ts](get-customer.use-case.unit.test.ts).
