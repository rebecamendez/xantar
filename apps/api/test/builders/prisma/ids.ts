/**
 * A valid UUID v7 for tests, readable by its last number: testUuid(100) ends in ...000000000100.
 * The 7 (version) and 8 (variant) must stay: the API's UUID validators reject an id without them.
 */
export function testUuid(n: number): string {
  return `00000000-0000-7000-8000-${String(n).padStart(12, '0')}`;
}

export const MISSING_ID = testUuid(99);
export const OTHER_RESTAURANT_ID = testUuid(50);

let sequence = 0;
const GENERATED_ID_START = 9_000;

/** A fresh id for each builder, far above the ids tests pick by hand. */
export function nextUuid(): string {
  sequence += 1;
  return testUuid(GENERATED_ID_START + sequence);
}
