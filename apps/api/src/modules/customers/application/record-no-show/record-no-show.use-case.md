# Record no-show

Adds one to a customer's no-show count. Once the count reaches the restaurant's threshold, the customer cannot book.

- **Who:** nobody directly: only other modules call it (`reservations`, when staff mark a no-show).
- **Entry points:** none: only other modules call it.
- **Changes:** the customer's no-show count goes up by one. It is one atomic update, so two no-shows recorded at once both count.
- **Scenarios:** [record-no-show.use-case.unit.test.ts](record-no-show.use-case.unit.test.ts), one per acceptance criterion.
