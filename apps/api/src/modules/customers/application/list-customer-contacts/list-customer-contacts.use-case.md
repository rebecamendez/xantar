# List customer contacts

Gives the name, phone and no-show count of several customers at once.

- **Who:** nobody directly: only other modules call it (`reservations`, to show staff who booked).
- **Entry points:** none: only other modules call it.
- **Changes:** nothing.
- **Scenarios:** [list-customer-contacts.use-case.unit.test.ts](list-customer-contacts.use-case.unit.test.ts), one per acceptance criterion.

It is a different use case from [Get customer](../get-customer/get-customer.use-case.md) on purpose: making a reservation never needs a phone, and only the staff view needs it. An id with no customer is left out of the answer.
