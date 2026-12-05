import { v7 as uuidv7 } from 'uuid';

import { IdGenerator } from '../domain/id-generator.js';

/** UUID v7: time-ordered, so new rows land at the end of the primary key index. */
export class UuidV7IdGenerator extends IdGenerator {
  public next(): string {
    return uuidv7();
  }
}
